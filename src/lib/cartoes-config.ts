// Modelos, formatos e URLs dos cartões. Módulo leve, sem dados, que o estúdio
// (componente do navegador) pode importar.

import type { JogoId, Periodo } from "./tipos";

export type ModeloCartao = "relatorio" | "abertura" | "mundial" | "total" | "capa" | "top10" | "internacional" | "subiu" | "caiu" | "pontos" | "vitorias" | "partidas" | "carta" | "animacao" | "animacao-internacional";
export type ModeloRanking = Exclude<ModeloCartao, "relatorio" | "carta" | "capa" | "abertura" | "mundial" | "total" | "animacao" | "animacao-internacional" | "internacional" | "pontos" | "vitorias" | "partidas">;
/** Modelos feitos para um jogador só (o estúdio mostra a lista de jogadores). */
export const MODELOS_DE_JOGADOR: ModeloCartao[] = ["carta"];
export type FormatoCartao = "stories" | "feed" | "horizontal";

export const MODELOS: { id: ModeloCartao; rotulo: string }[] = [
  { id: "relatorio", rotulo: "Relatório do dia" },
  { id: "abertura", rotulo: "Capa de abertura" },
  { id: "mundial", rotulo: "Brasil no top mundial" },
  { id: "total", rotulo: "Contas brasileiras nas rankeds" },
  { id: "capa", rotulo: "Top 3 (capa do jogo)" },
  { id: "top10", rotulo: "Top 15" },
  { id: "internacional", rotulo: "Top 15 internacional" },
  { id: "subiu", rotulo: "Maiores altas" },
  { id: "caiu", rotulo: "Maiores quedas" },
  { id: "pontos", rotulo: "Ganhos e perdas" },
  { id: "vitorias", rotulo: "Quem mais vence" },
  { id: "partidas", rotulo: "Quem mais joga" },
  { id: "carta", rotulo: "Carta do jogador" },
  { id: "animacao", rotulo: "Top 15 em animação (MP4, Shorts e WebM)" },
  { id: "animacao-internacional", rotulo: "Top 15 internacional em animação (inglês · MP4, Shorts e WebM)" },
];

/** Modelos de ranking, que saem nos três formatos (stories, feed e horizontal 16:9). Os de jogador e a capa têm formatos próprios. */
export const MODELOS_RANKING = MODELOS.filter(
  (m): m is { id: ModeloRanking; rotulo: string } => !MODELOS_DE_JOGADOR.includes(m.id) && m.id !== "relatorio" && m.id !== "capa" && m.id !== "abertura" && m.id !== "mundial" && m.id !== "total" && m.id !== "animacao" && m.id !== "animacao-internacional" && m.id !== "internacional" && m.id !== "pontos" && m.id !== "vitorias" && m.id !== "partidas",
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

/** Capa de abertura do ranking do dia, da semana ou do mês (o #1 de cada jogo, em leque): feed 4:5 e stories 9:16. Não depende do jogo. */
export type FormatoAbertura = "feed" | "stories";

export const FORMATOS_ABERTURA: { id: FormatoAbertura; rotulo: string; medida: string; largura: number; altura: number }[] = [
  { id: "stories", rotulo: "Abertura stories 9:16", medida: "1080×1920", largura: 1080, altura: 1920 },
  { id: "feed", rotulo: "Abertura feed 4:5", medida: "1080×1350", largura: 1080, altura: 1350 },
];

export function urlAbertura(periodo: Periodo, formato: FormatoAbertura) {
  return `${BASE}/cartoes/abertura/${periodo}/${formato}.png`;
}

/** Cartão "Brasil no mundial": brasileiros no top 10, 100, 500 e 1000 mundial de cada jogo. Não depende do jogo nem do período. */
export function urlMundial(formato: FormatoCartao) {
  return `${BASE}/cartoes/mundial/${formato}.png`;
}

/** Cartão "Brasileiros nas rankeds": o total de contas BR no ranking de cada jogo e a soma. Não depende do jogo nem do período. */
export function urlTotal(formato: FormatoCartao) {
  return `${BASE}/cartoes/total/${formato}.png`;
}

/** Cartão "Top 15 internacional": o top 15 mundial do jogo, com o país de cada um. Não depende do período. */
export function urlInternacional(jogo: JogoId, formato: FormatoCartao) {
  return `${BASE}/cartoes/internacional/${jogo}/${formato}.png`;
}

/** Cartão geral "Ganhos e perdas": os 10 maiores ganhos e perdas de pontos de rating, todos os jogos juntos. Depende só do período. */
export function urlPontos(periodo: Periodo, formato: FormatoCartao) {
  return `${BASE}/cartoes/pontos/${periodo}/${formato}.png`;
}

/** Cartão "Quem mais vence": top 10 de aproveitamento do ranking BR do jogo. Não depende do período; o SC2 não tem (sem V/D na fonte). */
/** Jogos com vitórias e derrotas na fonte, os únicos com o cartão "Quem mais vence". */
export const JOGOS_VITORIAS: JogoId[] = ["wc3", "aom", "aoe2", "aoe4"];

export function urlVitorias(jogo: JogoId, formato: FormatoCartao) {
  return `${BASE}/cartoes/vitorias/${jogo}/${formato}.png`;
}

/** Cartão "Quem mais joga": top 10 do ranking BR do jogo em número de partidas. Mesmos jogos do "Quem mais vence". */
export function urlPartidas(jogo: JogoId, formato: FormatoCartao) {
  return `${BASE}/cartoes/partidas/${jogo}/${formato}.png`;
}

/** Nome do PNG do relatório: "stories.png" no dia (o nome de sempre) e "stories-7d.png" / "stories-30d.png" na semana e no mês. */
export function arquivoRelatorio(formato: FormatoCartao, periodo: Periodo = "24h") {
  return periodo === "24h" ? `${formato}.png` : `${formato}-${periodo}.png`;
}

/** Cartão geral "Relatório do dia / da semana / do mês": o resumo do período em todos os jogos (no dia, os dados do painel Hoje). */
export function urlRelatorio(formato: FormatoCartao, periodo: Periodo = "24h") {
  return `${BASE}/cartoes/relatorio/${arquivoRelatorio(formato, periodo)}`;
}

/** Rótulo do relatório no estúdio, conforme o período. */
export const ROTULO_RELATORIO: Record<Periodo, string> = { "24h": "Relatório do dia", "7d": "Relatório da semana", "30d": "Relatório do mês" };
