import type { JogoId, LinhaRanking, Periodo } from "./tipos";

/** JSON de /cartoes/dados/<jogo>.json, lido pelo gerador de cartões de jogador no navegador. */
export interface DadosCartaoJogo {
  jogo: JogoId;
  dataColeta: string | null;
  fonte: string | null;
  ranking: Record<Periodo, LinhaRanking[]>;
  iconeJogo: string | null;
  /** Caminho de cada ícone de raça no site (/icones/racas/…png); o gerador troca por data URI ao carregar. */
  iconesFaccao: Record<string, string>;
}
