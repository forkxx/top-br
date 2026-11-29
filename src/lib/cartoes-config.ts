// Modelos, formatos e URLs dos cartões. Módulo leve, sem dados, que o estúdio
// (componente do navegador) pode importar.

import type { JogoId, Periodo } from "./tipos";

export type ModeloCartao = "top10" | "subiu" | "caiu" | "lider" | "jogador" | "carta";
export type ModeloRanking = Exclude<ModeloCartao, "jogador" | "carta">;
/** Modelos feitos para um jogador só (o estúdio mostra a lista de jogadores). */
export const MODELOS_DE_JOGADOR: ModeloCartao[] = ["jogador", "carta"];
export type FormatoCartao = "stories" | "feed" | "horizontal" | "youtube";

export const MODELOS: { id: ModeloCartao; rotulo: string }[] = [
  { id: "top10", rotulo: "Top 15" },
  { id: "subiu", rotulo: "Quem subiu" },
  { id: "caiu", rotulo: "Quem caiu" },
  { id: "lider", rotulo: "Líder do Brasil" },
  { id: "jogador", rotulo: "Destaque do jogador" },
  { id: "carta", rotulo: "Carta do jogador" },
];

/** Modelos de ranking, que saem nos quatro formatos. Os de jogador saem num formato só. */
export const MODELOS_RANKING = MODELOS.filter(
  (m): m is { id: ModeloRanking; rotulo: string } => !MODELOS_DE_JOGADOR.includes(m.id),
);

/** Carta colecionável do jogador: retrato 4:5, que cabe inteira no feed. */
export const CARTA = { largura: 1080, altura: 1350 };

export const FORMATOS: { id: FormatoCartao; rotulo: string; medida: string; largura: number; altura: number }[] = [
  { id: "stories", rotulo: "Stories 9:16", medida: "1080×1920", largura: 1080, altura: 1920 },
  { id: "feed", rotulo: "Feed 1:1", medida: "1080×1080", largura: 1080, altura: 1080 },
  { id: "horizontal", rotulo: "Horizontal 16:9", medida: "1920×1080", largura: 1920, altura: 1080 },
  { id: "youtube", rotulo: "Thumbnail do YouTube", medida: "1280×720", largura: 1280, altura: 720 },
];

export function ehModelo(m: string): m is ModeloCartao {
  return MODELOS.some((x) => x.id === m);
}

export function ehModeloRanking(m: string): m is ModeloRanking {
  return MODELOS_RANKING.some((x) => x.id === m);
}

export function ehFormato(f: string): f is FormatoCartao {
  return FORMATOS.some((x) => x.id === f);
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function urlCartao(jogo: JogoId, periodo: Periodo, modelo: ModeloCartao, formato: FormatoCartao) {
  return `${BASE}/cartoes/imagem/${jogo}/${periodo}/${modelo}/${formato}.png`;
}

/** Formatos do destaque do jogador: o quadrado do feed e o 9:16 do stories. */
export const FORMATOS_JOGADOR = FORMATOS.filter((f) => f.id === "feed" || f.id === "stories");

export function urlCartaoJogador(jogo: JogoId, periodo: Periodo, slug: string, formato: "feed" | "stories" = "feed") {
  return formato === "stories"
    ? `${BASE}/cartoes/jogador/${jogo}/${periodo}/stories/${slug}.png`
    : `${BASE}/cartoes/jogador/${jogo}/${periodo}/${slug}.png`;
}

/** Carta colecionável: não depende do período, mostra a situação atual. */
export function urlCarta(jogo: JogoId, slug: string) {
  return `${BASE}/cartoes/carta/${jogo}/${slug}.png`;
}
