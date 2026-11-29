// Gerador de cartões de jogador no navegador (destaque no feed e no stories e carta colecionável).
// Usa o mesmo desenho dos PNGs do build (cartoes-desenho.tsx) e o mesmo Satori que o ImageResponse
// do Next usa. O SVG vira PNG pelo próprio navegador (canvas); se o navegador não deixar, cai no
// resvg (WebAssembly, ~1,4 MB, só baixado nesse caso). Este módulo só é baixado quando alguém pede
// um cartão (import dinâmico), junto com as fontes e o JSON do jogo.
// Nada sai do navegador e nada é buscado fora do site: dados, ícones e fotos vêm do próprio build.

import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import {
  CARTA,
  elementoCarta,
  elementoCartaoJogador,
  legendaCarta,
  legendaCartaoJogador,
  prepararCamadasDoJogador,
  type Renderizador,
} from "./cartoes-desenho";
import type { DadosCartaoJogo } from "./gerador-tipos";
import { usarRecursos } from "./recursos-cartao";
import type { JogoId, Periodo } from "./tipos";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export type ModeloGerado = "feed" | "stories" | "carta";

export const MEDIDAS_GERADAS: Record<ModeloGerado, { largura: number; altura: number }> = {
  feed: { largura: 1080, altura: 1080 },
  stories: { largura: 1080, altura: 1920 },
  carta: CARTA,
};

type Fonte = { name: string; data: ArrayBuffer; weight: 500 | 700; style: "normal" };

let motor: Promise<void> | null = null;
let fontes: Promise<Fonte[]> | null = null;
const jogos = new Map<JogoId, DadosCartaoJogo>();
const jogosEmCarga = new Map<JogoId, Promise<DadosCartaoJogo>>();
const fotos = new Map<string, string | null>();

async function baixar(caminho: string) {
  const r = await fetch(`${BASE}${caminho}`);
  if (!r.ok) throw new Error(`Não foi possível baixar ${caminho} (${r.status})`);
  return r;
}

function carregarMotor() {
  motor ??= baixar("/cartoes/gerador/resvg.wasm")
    .then((r) => r.arrayBuffer())
    .then((b) => initWasm(b))
    .catch((e) => {
      motor = null;
      throw e;
    });
  return motor;
}

function carregarFontes() {
  fontes ??= Promise.all(
    (
      [
        ["Barlow", "barlow-700.woff", 700],
        ["Inter", "inter-500.woff", 500],
        ["Inter", "inter-700.woff", 700],
      ] as const
    ).map(async ([name, arquivo, weight]) => ({
      name,
      weight,
      style: "normal" as const,
      data: await (await baixar(`/cartoes/gerador/${arquivo}`)).arrayBuffer(),
    })),
  ).catch((e) => {
    fontes = null;
    throw e;
  });
  return fontes;
}

function carregarJogo(jogoId: JogoId) {
  let p = jogosEmCarga.get(jogoId);
  if (!p) {
    p = baixar(`/cartoes/dados/${jogoId}.json`)
      .then((r) => r.json() as Promise<DadosCartaoJogo>)
      .then((d) => {
        jogos.set(jogoId, d);
        return d;
      })
      .catch((e) => {
        jogosEmCarga.delete(jogoId);
        throw e;
      });
    jogosEmCarga.set(jogoId, p);
  }
  return p;
}

function paraDataUri(bytes: Uint8Array, tipo: string) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${tipo};base64,${btoa(bin)}`;
}

const fotosEmCarga = new Map<JogoId, Promise<void>>();

/** Fotos conferidas e embutidas no build (as mesmas dos PNGs); só baixadas quando o jogador tem foto. */
function carregarFotos(jogoId: JogoId) {
  let p = fotosEmCarga.get(jogoId);
  if (!p) {
    p = baixar(`/cartoes/dados/${jogoId}-fotos.json`)
      .then((r) => r.json() as Promise<Record<string, string>>)
      .then((d) => {
        for (const [url, dado] of Object.entries(d)) fotos.set(url, dado);
      })
      .catch(() => {
        // Sem as fotos, o cartão sai com o "?" (ou a raça no SC2); tenta de novo no próximo pedido.
        fotosEmCarga.delete(jogoId);
      });
    fotosEmCarga.set(jogoId, p);
  }
  return p;
}

usarRecursos({
  ranking: (j, p) => jogos.get(j)?.ranking[p] ?? [],
  serie: (contaId, j, p) => jogos.get(j)?.series[p][contaId] ?? [],
  dataColeta: (j) => {
    const d = jogos.get(j)?.dataColeta;
    return d ? new Date(d) : null;
  },
  fonte: (j) => jogos.get(j)?.fonte ?? null,
  foto: (url) => (url ? (fotos.get(url) ?? null) : null),
  iconeFaccao: (j, nome) => jogos.get(j)?.iconesFaccao[nome] ?? null,
  iconeJogo: (j) => jogos.get(j)?.iconeJogo ?? null,
});

/** Rasteriza com o próprio navegador (rápido, usa a placa de vídeo): o SVG vira imagem e é desenhado num canvas. */
async function rasterizarNoNavegador(svg: string, largura: number, altura: number): Promise<Blob> {
  const img = new Image();
  img.width = largura;
  img.height = altura;
  await new Promise<void>((ok, falha) => {
    img.onload = () => ok();
    img.onerror = () => falha(new Error("SVG não abriu"));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Sem canvas");
  ctx.drawImage(img, 0, 0, largura, altura);
  // Em navegador que não libera o canvas (SVG "contamina" a imagem), toBlob falha e cai no resvg.
  return new Promise((ok, falha) => canvas.toBlob((b) => (b ? ok(b) : falha(new Error("Canvas vazio"))), "image/png"));
}

/** Rasteriza com o resvg (WebAssembly), o mesmo motor que o Next usa sem o sharp. Mais lento, mas igual em todo navegador. */
async function rasterizarComResvg(svg: string, largura: number): Promise<Blob> {
  await carregarMotor();
  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: largura } });
  const img = resvg.render();
  const png = img.asPng();
  img.free();
  resvg.free();
  return new Blob([png as BlobPart], { type: "image/png" });
}

let navegadorRasteriza: boolean | null = null;

async function svgParaPng(svg: string, largura: number, altura: number): Promise<Blob> {
  if (navegadorRasteriza !== false) {
    try {
      const b = await rasterizarNoNavegador(svg, largura, altura);
      navegadorRasteriza = true;
      return b;
    } catch {
      navegadorRasteriza = false;
    }
  }
  return rasterizarComResvg(svg, largura);
}

async function blobParaDataUri(b: Blob) {
  return paraDataUri(new Uint8Array(await b.arrayBuffer()), "image/png");
}

const renderizarCamada: Renderizador = async (elemento, largura, altura) => {
  const svg = await satori(elemento, { width: largura, height: altura, fonts: await carregarFontes() });
  return blobParaDataUri(await svgParaPng(svg, largura, altura));
};

/** Legenda sugerida para o cartão, igual à do estúdio. */
export async function legendaGerada(jogoId: JogoId, slug: string, periodo: Periodo, modelo: ModeloGerado) {
  await carregarJogo(jogoId);
  return modelo === "carta" ? legendaCarta(jogoId, slug) : legendaCartaoJogador(jogoId, periodo, slug);
}

/** Gera o PNG do cartão do jogador. null se o jogador não estiver no ranking do jogo. */
export async function gerarCartao(jogoId: JogoId, slug: string, periodo: Periodo, modelo: ModeloGerado): Promise<Blob | null> {
  const [, dados] = await Promise.all([carregarFontes(), carregarJogo(jogoId)]);
  const linha = dados.ranking[modelo === "carta" ? "7d" : periodo].find((l) => l.jogador.slug === slug);
  if (!linha) return null;
  if (linha.jogador.fotoUrl) await carregarFotos(jogoId);
  // Como no build: o destaque usa as camadas fixas já prontas; a carta desenha tudo direto.
  if (modelo !== "carta") await prepararCamadasDoJogador(jogoId, linha.atual.posicaoBR, modelo, renderizarCamada);
  const elemento = modelo === "carta" ? elementoCarta({ jogoId, slug }) : elementoCartaoJogador({ jogoId, periodo, slug, formato: modelo });
  if (!elemento) return null;
  const { largura, altura } = MEDIDAS_GERADAS[modelo];
  const svg = await satori(elemento, { width: largura, height: altura, fonts: await carregarFontes() });
  return svgParaPng(svg, largura, altura);
}
