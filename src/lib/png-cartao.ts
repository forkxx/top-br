// PNG dos cartões no build, com cache por conteúdo e compressão.
//
// 1. Cache por conteúdo: o desenho (a árvore do Satori, com fotos e camadas já embutidas) vira um
//    hash, junto com a "versão do desenho" (hash dos arquivos de código, fontes e ícones usados).
//    Se o hash já estiver em .cache-cartoes/ (guardado entre builds pelo actions/cache), o PNG
//    pronto é reaproveitado sem passar pelo Satori nem pelo resvg. Dois builds com os mesmos dados
//    dão PNGs idênticos byte a byte, então o reaproveitamento não muda nada no resultado. Em
//    30/11/2026, entre duas coletas seguidas, 80 dos 206 cartões não mudaram.
// 2. Compressão: o PNG cheio do resvg (média 1,87 MB) sai em PNG com paleta de 256 cores e
//    pontilhado (libimagequant, via sharp): ~89% menor, mesmo formato e mesmo tamanho em pixels.
//    Esforço 4 (era 7 até 11/12/2026): metade do tempo de compressão (113 × 211 ms por cartão),
//    arquivo ~14% maior e diferença invisível (45 dB de PSNR contra o desenho original; 47 dB no 7).
// 3. Prévia leve: uma cópia WebP (qualidade 90, esforço 2: metade do tempo do 4, mesmo tamanho) do desenho original fica no cache, indexada pelo
//    hash do PNG final; scripts/pos-build-cartoes.mjs a copia para o lado de cada PNG em out/
//    (o Estúdio mostra a WebP e o botão de baixar continua entregando o PNG).

import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import sharp from "sharp";
import { fotoPronta } from "./fotos-cartao";

type Opcoes = ConstructorParameters<typeof ImageResponse>[1];

const RAIZ = process.cwd();
export const PASTA_CACHE_CARTOES = join(RAIZ, ".cache-cartoes");
/**
 * O que muda o desenho sem aparecer na árvore de elementos: as versões do Satori/resvg (no
 * package-lock) e as fontes. O código dos componentes não entra aqui porque a árvore é expandida
 * antes do hash (ver expandir): mudar um componente muda a árvore e só os cartões afetados são
 * redesenhados; mudar o cálculo do ranking sem mudar o cartão não redesenha nada.
 */
const ENTRADAS_DA_VERSAO = ["package-lock.json", "assets/fonts", "src/lib/fontes-cartao.ts", "src/lib/png-cartao.ts"];
/** Mude para forçar um cache novo (por exemplo, ao trocar a compressão). */
const FORMATO = "png256-dither1-e4-webp90-e2-v2";

let versao: string | null = null;

function arquivosDe(caminho: string, saida: string[]) {
  if (!existsSync(caminho)) return;
  if (statSync(caminho).isFile()) {
    saida.push(caminho);
    return;
  }
  for (const nome of readdirSync(caminho).sort()) arquivosDe(join(caminho, nome), saida);
}

/** Hash dos arquivos que definem o desenho dos cartões (calculado uma vez por processo). */
function versaoDoDesenho() {
  if (versao) return versao;
  const h = createHash("sha1").update(FORMATO);
  const arquivos: string[] = [];
  for (const e of ENTRADAS_DA_VERSAO) arquivosDe(join(RAIZ, e), arquivos);
  for (const f of arquivos) h.update(f.slice(RAIZ.length)).update(readFileSync(f));
  versao = h.digest("hex");
  return versao;
}

/**
 * Expande os componentes da árvore (chama cada função com as props, como o Satori faz) até sobrar
 * só elementos simples: div, span, img, svg… com estilos, textos e imagens já embutidas.
 */
function expandir(no: unknown): unknown {
  if (Array.isArray(no)) return no.map(expandir);
  if (!no || typeof no !== "object") return no;
  const el = no as { type?: unknown; props?: Record<string, unknown> };
  if (!("type" in el) || !("props" in el)) return no;
  const props = el.props ?? {};
  if (typeof el.type === "function") return expandir((el.type as (p: unknown) => unknown)(props));
  const { children, ...resto } = props;
  // Fragmento (símbolo) vira só os filhos.
  if (typeof el.type === "symbol") return expandir(children);
  return { t: el.type, p: resto, c: expandir(children) };
}

/**
 * Hash do desenho: a árvore de elementos já expandida, em JSON. Cada URL de foto leva junto se a
 * foto carregou neste build, para um cartão desenhado com "?" não ser reaproveitado quando a foto
 * voltar.
 */
function hashDoDesenho(elemento: ReactElement, opcoes: Opcoes) {
  const json = JSON.stringify(
    { elemento: expandir(elemento), largura: opcoes?.width, altura: opcoes?.height },
    (_chave, valor) => {
      if (typeof valor === "function") return `funcao:${valor.name ?? "?"}`;
      if (typeof valor === "symbol") return String(valor);
      if (typeof valor === "string" && /^https?:\/\//.test(valor)) return `${valor}#${fotoPronta(valor) ? "ok" : "sem"}`;
      return valor;
    },
  );
  return createHash("sha1").update(versaoDoDesenho()).update(json).digest("hex");
}

function lerDoCache(arquivo: string): Buffer | null {
  if (!existsSync(arquivo)) return null;
  try {
    const agora = new Date();
    utimesSync(arquivo, agora, agora); // marca como usado neste build (o workflow limpa os não usados)
    return readFileSync(arquivo);
  } catch {
    return null;
  }
}

function gravarNoCache(arquivo: string, bytes: Buffer) {
  try {
    mkdirSync(PASTA_CACHE_CARTOES, { recursive: true });
    writeFileSync(arquivo, bytes);
  } catch {
    // O cache é só economia de tempo: se não der para gravar, o cartão sai do mesmo jeito.
  }
}

const estatisticas = { reaproveitados: 0, desenhados: 0 };

/**
 * Registro de cada cartão (reaproveitado ou desenhado, e em quantos ms) em .cache-cartoes/.registro.
 * O `next build` desenha em vários processos, então cada um acrescenta linhas no mesmo arquivo;
 * scripts/resumo-cartoes.mjs lê e imprime o resumo no log do GitHub.
 */
export const ARQUIVO_REGISTRO = join(PASTA_CACHE_CARTOES, ".registro");
function registrar(desenhado: boolean, ms: number) {
  try {
    mkdirSync(PASTA_CACHE_CARTOES, { recursive: true });
    appendFileSync(ARQUIVO_REGISTRO, `${desenhado ? "D" : "R"}\t${Math.round(ms)}\n`);
  } catch {
    // Só estatística.
  }
}

/** PNG comprimido do cartão (do cache ou desenhado agora), como resposta da rota estática. */
export async function respostaCartao(elemento: ReactElement, opcoes: Opcoes): Promise<Response> {
  const inicio = performance.now();
  const hash = hashDoDesenho(elemento, opcoes);
  const arquivo = join(PASTA_CACHE_CARTOES, `${hash}.png`);
  let png = lerDoCache(arquivo);
  const desenhado = !png;
  if (png) {
    estatisticas.reaproveitados++;
  } else {
    const bruto = Buffer.from(await new ImageResponse(elemento, opcoes).arrayBuffer());
    const [comprimido, webp] = await Promise.all([
      sharp(bruto).png({ palette: true, colours: 256, dither: 1, effort: 4, compressionLevel: 9 }).toBuffer(),
      sharp(bruto).webp({ quality: 90, effort: 2 }).toBuffer(),
    ]);
    png = comprimido;
    estatisticas.desenhados++;
    gravarNoCache(arquivo, png);
    gravarNoCache(join(PASTA_CACHE_CARTOES, `${createHash("sha1").update(png).digest("hex")}.webp`), webp);
  }
  registrar(desenhado, performance.now() - inicio);
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png" } });
}

/**
 * Camada fixa (fundo, moldura) desenhada pelo ImageResponse, sem compressão (ela entra dentro de
 * outros cartões), com o mesmo cache por conteúdo.
 */
export async function pngBrutoComCache(elemento: ReactElement, opcoes: Opcoes): Promise<Buffer> {
  const arquivo = join(PASTA_CACHE_CARTOES, `${hashDoDesenho(elemento, opcoes)}.camada.png`);
  const guardado = lerDoCache(arquivo);
  if (guardado) return guardado;
  const bruto = Buffer.from(await new ImageResponse(elemento, opcoes).arrayBuffer());
  gravarNoCache(arquivo, bruto);
  return bruto;
}

export function estatisticasCartoes() {
  return { ...estatisticas };
}

/**
 * Publicação em duas etapas (.github/workflows/pages.yml): na etapa rápida (CARTOES_ADIADOS=1) as
 * rotas de cartão não desenham nada e devolvem um marcador; o workflow põe no lugar os cartões da
 * publicação anterior, e a etapa completa troca pelos novos minutos depois.
 *
 * Na etapa completa, os cartões são desenhados em jobs paralelos (CARTOES_GRUPO, um por runner):
 * cada job desenha só o seu grupo, e o job final junta os caches e monta o site com tudo
 * reaproveitado. Fora do grupo, a rota devolve o marcador, como na etapa rápida.
 */
export const GRUPOS_CARTOES: Record<string, (tipo: string, chave: string) => boolean> = {
  // Prévias do link do perfil: ~50% do tempo, divididas ao meio pelo nome do arquivo.
  "link-1": (tipo, chave) => tipo === "link" && metade(chave) === 0,
  "link-2": (tipo, chave) => tipo === "link" && metade(chave) === 1,
  // Ranking por jogo/período/modelo: ~20%.
  imagem: (tipo) => tipo === "imagem",
  // Capas, abertura e o resto (tipos novos caem aqui).
  demais: (tipo) => tipo !== "link" && tipo !== "imagem",
};

function metade(chave: string) {
  return createHash("sha1").update(chave).digest()[0] % 2;
}

export async function cartoesAdiados(tipo: string, params: Promise<Record<string, string>>): Promise<boolean> {
  if (process.env.CARTOES_ADIADOS === "1") return true;
  const grupo = process.env.CARTOES_GRUPO;
  if (!grupo) return false;
  const doGrupo = GRUPOS_CARTOES[grupo];
  if (!doGrupo) throw new Error(`CARTOES_GRUPO desconhecido: ${grupo}`);
  return !doGrupo(tipo, JSON.stringify(await params));
}

export function cartaoAdiado() {
  return new Response("cartão adiado para a etapa completa da publicação", { headers: { "Content-Type": "image/png" } });
}
