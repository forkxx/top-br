// Chamadas HTTP da coleta: User-Agent genérico do projeto, tempo limite,
// novas tentativas com espera e uma pausa entre chamadas para não sobrecarregar as fontes.
//
// Cada chamada é contada no jogo que está sendo coletado (medidas gravadas em dados/estado.json):
// chamadas, novas tentativas, respostas 429, respostas 304 e KB baixados.
//
// Requisições condicionais: a resposta de cada URL fica em .cache-http/ com o ETag e o
// Last-Modified. Na coleta seguinte, a chamada manda If-None-Match/If-Modified-Since; se a fonte
// responder 304, o corpo guardado é reaproveitado sem baixar de novo. A pasta não vai para o git:
// o workflow de coleta a guarda com actions/cache entre uma execução e outra.
// Proteções contra 304 enganoso: hosts em HOSTS_SEM_304 nunca usam o cache (o aoe4world passou a
// responder 304 a toda coleta e o ranking do AoE4 ficou congelado de 30/11 a 01/12), e um corpo
// guardado há mais de IDADE_MAXIMA_CACHE é buscado de novo sem cabeçalhos condicionais.
// Um 429 ou 503 com Retry-After espera o tempo pedido pela fonte (até 60 s) antes de tentar de novo.

import { AsyncLocalStorage } from "node:async_hooks";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const USER_AGENT = "top-br-coleta/1.0 (+https://github.com/forkxx/top-br)";
const PASTA_CACHE = join(process.cwd(), ".cache-http");
const ESPERA_MAXIMA_RETRY_AFTER = 60_000;
/** Fontes cujo 304 não é confiável: sempre baixam a resposta inteira. */
const HOSTS_SEM_304 = ["aoe4world.com"];
/** Um corpo guardado há mais tempo que isso é baixado de novo, mesmo que a fonte diga 304. */
const IDADE_MAXIMA_CACHE = 6 * 3600_000;

function usaCache(url: string) {
  const host = new URL(url).hostname;
  return !HOSTS_SEM_304.some((h) => host === h || host.endsWith(`.${h}`));
}

export const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Medidas de rede de um jogo numa coleta. */
export interface MedidasRede {
  chamadas: number;
  novasTentativas: number;
  http429: number;
  naoMudou304: number;
  kbBaixados: number;
}

export const novasMedidas = (): MedidasRede => ({ chamadas: 0, novasTentativas: 0, http429: 0, naoMudou304: 0, kbBaixados: 0 });

/** Contexto da coleta de um jogo: as chamadas feitas dentro dele somam nas medidas desse jogo. */
export const contextoColeta = new AsyncLocalStorage<{ jogo: string; medidas: MedidasRede }>();

function medidas(): MedidasRede {
  return contextoColeta.getStore()?.medidas ?? novasMedidas();
}

interface ItemCache {
  etag?: string | null;
  lastModified?: string | null;
  /** Quando o corpo foi baixado (ISO). Itens antigos sem este campo são tratados como vencidos. */
  em?: string;
  corpo: string;
}

function arquivoCache(url: string) {
  return join(PASTA_CACHE, createHash("sha1").update(url).digest("hex") + ".json");
}

function lerCache(url: string): ItemCache | null {
  if (!usaCache(url)) return null;
  const f = arquivoCache(url);
  if (!existsSync(f)) return null;
  try {
    const item = JSON.parse(readFileSync(f, "utf8")) as ItemCache;
    const idade = item.em ? Date.now() - Date.parse(item.em) : Infinity;
    return idade <= IDADE_MAXIMA_CACHE ? item : null;
  } catch {
    return null;
  }
}

function gravarCache(url: string, item: ItemCache) {
  try {
    mkdirSync(PASTA_CACHE, { recursive: true });
    writeFileSync(arquivoCache(url), JSON.stringify(item));
  } catch {
    // Cache é só economia: se não der para gravar, a coleta segue.
  }
}

/** Milissegundos pedidos no Retry-After (segundos ou data HTTP), ou null. */
function retryAfter(valor: string | null): number | null {
  if (!valor) return null;
  const s = Number(valor);
  if (Number.isFinite(s)) return Math.min(ESPERA_MAXIMA_RETRY_AFTER, Math.max(0, s * 1000));
  const data = Date.parse(valor);
  return Number.isFinite(data) ? Math.min(ESPERA_MAXIMA_RETRY_AFTER, Math.max(0, data - Date.now())) : null;
}

export async function buscarJson<T = unknown>(url: string, opcoes: { tentativas?: number; pausaMs?: number } = {}): Promise<T> {
  const { tentativas = 3, pausaMs = 1000 } = opcoes;
  const m = medidas();
  let ultimoErro: unknown;
  let espera: number | null = null;
  for (let i = 0; i < tentativas; i++) {
    if (i > 0) {
      m.novasTentativas++;
      await esperar(espera ?? 2000 * 2 ** i);
    }
    espera = null;
    try {
      const guardado = lerCache(url);
      const headers: Record<string, string> = { "User-Agent": USER_AGENT, Accept: "application/json" };
      if (guardado?.etag) headers["If-None-Match"] = guardado.etag;
      if (guardado?.lastModified) headers["If-Modified-Since"] = guardado.lastModified;
      m.chamadas++;
      const resposta = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
      if (resposta.status === 304 && guardado) {
        m.naoMudou304++;
        await esperar(pausaMs);
        return JSON.parse(guardado.corpo) as T;
      }
      if (resposta.status === 404) throw new ErroDefinitivo(`404 em ${url}`);
      if (resposta.status === 429) m.http429++;
      if (resposta.status === 429 || resposta.status === 503) espera = retryAfter(resposta.headers.get("retry-after"));
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${url}`);
      const corpo = await resposta.text();
      m.kbBaixados += Buffer.byteLength(corpo) / 1024;
      const dados = JSON.parse(corpo) as T;
      const etag = resposta.headers.get("etag");
      const lastModified = resposta.headers.get("last-modified");
      if ((etag || lastModified) && usaCache(url)) gravarCache(url, { etag, lastModified, em: new Date().toISOString(), corpo });
      await esperar(pausaMs);
      return dados;
    } catch (erro) {
      ultimoErro = erro;
      if (erro instanceof ErroDefinitivo) break;
      console.warn(`  tentativa ${i + 1} falhou: ${(erro as Error).message}`);
    }
  }
  throw ultimoErro;
}

export class ErroDefinitivo extends Error {}

/** Lança erro se a condição falhar: cada adaptador valida o formato da resposta. */
export function validar(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(`Resposta inesperada da fonte: ${mensagem}`);
}
