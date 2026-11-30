// Modelos, formatos e URLs dos cartões. Módulo leve, sem dados, que o estúdio
// (componente do navegador) pode importar.

import type { JogoId, Periodo } from "./tipos";

export type ModeloCartao = "abertura" | "mundial" | "capa" | "top10" | "internacional" | "subiu" | "caiu" | "pontos" | "lider" | "jogador" | "carta" | "animacao";
export type ModeloRanking = Exclude<ModeloCartao, "jogador" | "carta" | "capa" | "abertura" | "mundial" | "animacao" | "internacional" | "pontos">;
/** Modelos feitos para um jogador só (o estúdio mostra a lista de jogadores). */
export const MODELOS_DE_JOGADOR: ModeloCartao[] = ["jogador", "carta"];
export type FormatoCartao = "stories" | "feed" | "horizontal";

export const MODELOS: { id: ModeloCartao; rotulo: string }[] = [
  { id: "abertura", rotulo: "Capa de abertura" },
  { id: "mundial", rotulo: "Brasil no mundial" },
  { id: "capa", rotulo: "Capa do jogo" },
  { id: "top10", rotulo: "Top 15" },
  { id: "internacional", rotulo: "Top 15 internacional" },
  { id: "subiu", rotulo: "Quem subiu" },
  { id: "caiu", rotulo: "Quem caiu" },
  { id: "pontos", rotulo: "Ganhos e perdas (geral)" },
  { id: "lider", rotulo: "Líder do Brasil" },
  { id: "jogador", rotulo: "Destaque do jogador" },
  { id: "carta", rotulo: "Carta do jogador" },
  { id: "animacao", rotulo: "Animação do top 15 (MP4 e GIF)" },
];

/** Modelos de ranking, que saem nos três formatos (stories, feed e horizontal 16:9). Os de jogador e a capa têm formatos próprios. */
export const MODELOS_RANKING = MODELOS.filter(
  (m): m is { id: ModeloRanking; rotulo: string } => !MODELOS_DE_JOGADOR.includes(m.id) && m.id !== "capa" && m.id !== "abertura" && m.id !== "mundial" && m.id !== "animacao" && m.id !== "internacional" && m.id !== "pontos",
);

/** Modelos que também saem no geral, com todos os jogos juntos ("todos" no lugar do jogo). */
export const MODELOS_GERAIS = ["subiu", "caiu"] as const satisfies readonly ModeloRanking[];
export const JOGO_TODOS = "todos";

export function ehModeloGeral(m: string): m is (typeof MODELOS_GERAIS)[number] {
  return (MODELOS_GERAIS as readonly string[]).includes(m);
}

/** Carta colecionável do jogador: retrato 4:5, que cabe inteira no feed. */
export const CARTA = { largura: 1080, altura: 1350 };

export const FORMATOS: { id: FormatoCartao; rotulo: string; medida: string; largura: number; altura: number }[] = [
  { id: "stories", rotulo: "Stories 9:16", medida: "1080×1920", largura: 1080, altura: 1920 },
  { id: "feed", rotulo: "Feed 1:1", medida: "1080×1080", largura: 1080, altura: 1080 },
  { id: "horizontal", rotulo: "Horizontal 16:9", medida: "1920×1080", largura: 1920, altura: 1080 },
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

export function urlCartao(jogo: JogoId | typeof JOGO_TODOS, periodo: Periodo, modelo: ModeloCartao, formato: FormatoCartao) {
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

/** Capa do ranking da semana (top 3 em cartas colecionáveis): feed 4:5 e stories 9:16. */
export const FORMATOS_CAPA: { id: "feed" | "stories"; rotulo: string; medida: string; largura: number; altura: number }[] = [
  { id: "stories", rotulo: "Capa stories 9:16", medida: "1080×1920", largura: 1080, altura: 1920 },
  { id: "feed", rotulo: "Capa feed 4:5", medida: "1080×1350", largura: 1080, altura: 1350 },
];

export function urlCapa(jogo: JogoId, formato: "feed" | "stories") {
  return `${BASE}/cartoes/capa/${jogo}/${formato}.png`;
}

/** Capa de abertura da semana (o #1 de cada jogo, em leque): feed 4:5 e stories 9:16. Não depende do jogo. */
export type FormatoAbertura = "feed" | "stories";

export const FORMATOS_ABERTURA: { id: FormatoAbertura; rotulo: string; medida: string; largura: number; altura: number }[] = [
  { id: "stories", rotulo: "Abertura stories 9:16", medida: "1080×1920", largura: 1080, altura: 1920 },
  { id: "feed", rotulo: "Abertura feed 4:5", medida: "1080×1350", largura: 1080, altura: 1350 },
];

export function urlAbertura(formato: FormatoAbertura) {
  return `${BASE}/cartoes/abertura/${formato}.png`;
}

/** Cartão "Brasil no mundial": brasileiros no top 10, 100, 500 e 1000 mundial de cada jogo. Não depende do jogo nem do período. */
export function urlMundial(formato: FormatoCartao) {
  return `${BASE}/cartoes/mundial/${formato}.png`;
}

/** Cartão "Top 15 internacional": o top 15 mundial do jogo, com o país de cada um. Não depende do período. */
export function urlInternacional(jogo: JogoId, formato: FormatoCartao) {
  return `${BASE}/cartoes/internacional/${jogo}/${formato}.png`;
}

/** Cartão geral "Ganhos e perdas": os 10 maiores ganhos e perdas de pontos de rating, todos os jogos juntos. Depende só do período. */
export function urlPontos(periodo: Periodo, formato: FormatoCartao) {
  return `${BASE}/cartoes/pontos/${periodo}/${formato}.png`;
}
