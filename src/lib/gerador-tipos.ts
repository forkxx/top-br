import type { JogoId, LinhaRanking, Periodo } from "./tipos";

/** JSON de /cartoes/dados/<jogo>.json, lido pelo gerador de cartões de jogador no navegador. */
export interface DadosCartaoJogo {
  jogo: JogoId;
  dataColeta: string | null;
  fonte: string | null;
  pontosSerie: number;
  ranking: Record<Periodo, LinhaRanking[]>;
  series: Record<Periodo, Record<string, number[]>>;
  iconeJogo: string | null;
  iconesFaccao: Record<string, string>;
}
