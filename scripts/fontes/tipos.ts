import type { JogoId } from "../../src/lib/tipos.ts";
import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";

export interface ResultadoFonte {
  temporada: string | null;
  entradas: EntradaColetada[];
  /**
   * Total de contas BR no ranking segundo a própria fonte, quando ela informa (AoE4: total_count do
   * filtro por país). Serve ao cartão "Brasileiros nas rankeds" quando a coleta lê só uma parte.
   */
  totalBr?: number | null;
  /** Top mundial (todas as nacionalidades), quando a fonte permite. Falhar aqui não derruba a coleta BR. */
  topoMundial?: { fonte?: string; temporada?: string | null; entradas: EntradaColetada[]; porNivel?: EntradaColetada[] } | null;
}

/**
 * Quantas contas do topo mundial são guardadas para os cartões internacionais. Os cartões mostram 15,
 * mas a coleta guarda 25: contas da lista de exclusão (contas extras da mesma pessoa, hackers) saem na
 * leitura, e a animação usa as posições 16 a 20 para quem entra e sai do top 15.
 */
export const TAMANHO_TOPO_MUNDIAL = 25;

export interface Fonte {
  jogo: JogoId;
  /** Nome da fonte, como aparece no crédito do site. */
  nome: string;
  modo: string;
  /** `curadas`: contas da lista curada desse jogo, buscadas mesmo sem bandeira BR. */
  coletar(curadas: string[]): Promise<ResultadoFonte>;
}

export function nomeLegivel(chave: string) {
  return chave.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}
