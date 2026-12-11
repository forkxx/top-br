// Chamadas HTTP da coleta: User-Agent genérico do projeto, tempo limite,
// novas tentativas com espera e uma pausa entre chamadas para não sobrecarregar as fontes.
//
// Cada chamada é contada no jogo que está sendo coletado (medidas gravadas em dados/estado.json):
// chamadas, novas tentativas, respostas 429, respostas 304 e KB baixados.
//
// Sem requisições condicionais: até 11/12/2026 a resposta de cada URL era guardada com ETag e
// Last-Modified em .cache-http/, mas nenhuma fonte respondeu 304 em nenhuma coleta (auditoria da
// publicação, ciclo 11). O campo naoMudou304 continua nas medidas, sempre 0.
// Um 429 ou 503 com Retry-After espera o tempo pedido pela fonte (até 60 s) antes de tentar de novo.

import { AsyncLocalStorage } from "node:async_hooks";

const USER_AGENT = "top-br-coleta/1.0 (+https://github.com/forkxx/top-br)";
const ESPERA_MAXIMA_RETRY_AFTER = 60_000;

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
      const headers: Record<string, string> = { "User-Agent": USER_AGENT, Accept: "application/json" };
      m.chamadas++;
      const resposta = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
      if (resposta.status === 404) throw new ErroDefinitivo(`404 em ${url}`);
      if (resposta.status === 429) m.http429++;
      if (resposta.status === 429 || resposta.status === 503) espera = retryAfter(resposta.headers.get("retry-after"));
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${url}`);
      const corpo = await resposta.text();
      m.kbBaixados += Buffer.byteLength(corpo) / 1024;
      const dados = JSON.parse(corpo) as T;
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
