import type { JogoId, LinhaRanking, Periodo } from "./tipos";

/** JSON de /cartoes/dados/<jogo>.json, lido pelo gerador de cartões de jogador no navegador. */
export interface DadosCartaoJogo {
  jogo: JogoId;
  dataColeta: string | null;
  fonte: string | null;
  ranking: Record<Periodo, LinhaRanking[]>;
  iconeJogo: string | null;
  iconesFaccao: Record<string, string>;
}
