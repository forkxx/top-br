// Tipos que seguem o modelo de dados da documentação inicial:
// Jogo, Jogador, Conta, Snapshot e Entrada do ranking.
// São preenchidos a partir dos snapshots reais da coleta (src/lib/dados.ts).

import type { OutraRaca } from "./tipos-coleta";

export type JogoId = "wc3" | "aom" | "aoe2" | "aoe4" | "sc2";

export type Periodo = "24h" | "48h" | "7d" | "30d";

export interface Jogo {
  id: JogoId;
  sigla: string;
  nome: string;
  /** Cor de identidade do jogo (fundos, bordas e traços). */
  cor: string;
  /** Cor do texto escrito sobre `cor`. */
  corTexto: string;
  /** Edição e modo acompanhados, ex.: "Reforged · 1v1". */
  modo: string;
  /** Fonte dos dados, citada no site e nos cartões. */
  fonte: string;
  /** Nome do rating no jogo: MMR no Warcraft III e no StarCraft II (como nas fontes), ELO nos demais. */
  rating: "ELO" | "MMR";
  /** Como a comunidade chama a escolha do jogador: raça, deus, civilização. */
  rotuloFaccao: string;
  /** Mostra a facção (raça) no site e nos cartões. Só no Warcraft III; nos outros jogos ela segue coletada, mas fica oculta. */
  mostraFaccao?: boolean;
  /** A posição mundial não vem da fonte: é estimada pelo MMR em outro ladder (SC2: no SC2Pulse). O site mostra "~#145". */
  posicaoMundialEstimada?: boolean;
  faccoes: string[];
  mapas: string[];
}

export interface Jogador {
  id: string;
  /** Usado na URL do perfil. */
  slug: string;
  nick: string;
  pais: "BR";
  /** Sigla do estado (UF), vinda da lista curada; vazia quando não informada. */
  uf: string;
  /** Foto do jogador, quando a fonte fornecer. Sem foto, o avatar mostra o ícone de interrogação. */
  fotoUrl: string | null;
  verificado: boolean;
}

export interface Conta {
  id: string;
  jogadorId: string;
  jogoId: JogoId;
  /** BattleTag (WC3), profile_id (AoE2, AoE4, AoM) ou "cbsc2-<userId>" (SC2, ladder da CBSC2). */
  idExterno: string;
  /** Id da URL do perfil na fonte, quando difere de `idExterno` (SC2: personagem); null se não houver. */
  idPerfil: string | null;
  nickNoJogo: string;
  /** Raça, civilização ou deus mais usado; vazio quando a fonte não informa. */
  faccaoPrincipal: string;
}

export interface EntradaRanking {
  contaId: string;
  posicaoBR: number;
  /** null quando a fonte não informa. */
  posicaoMundial: number | null;
  elo: number;
  vitorias: number;
  derrotas: number;
  /** WC3: outras raças da conta, com o MMR de cada uma (e o nível, nas coletas desde 04/12/2026). */
  outrasRacas?: OutraRaca[];
  /** WC3: nível da W3Champions (pontos de ranking) da raça desta entrada; ausente nas coletas antes de 30/11/2026. */
  nivel?: number;
}

export interface Snapshot {
  id: string;
  jogoId: JogoId;
  modo: "1v1";
  /** ISO 8601. */
  coletadoEm: string;
  entradas: EntradaRanking[];
}

/** Linha do ranking já com as variações calculadas para um período. */
export interface LinhaRanking {
  conta: Conta;
  jogador: Jogador;
  atual: EntradaRanking;
  /** posição anterior − posição atual (positivo = subiu). */
  variacaoPosicao: number;
  /** ELO atual − ELO anterior. */
  variacaoElo: number;
  /** Não estava no ranking no início do período. */
  novo: boolean;
  /** Ainda não há coleta perto do início do período (ou mudou a temporada): sem variação. */
  semHistorico: boolean;
  /** Posição BR no início do período (null se não estava no ranking). */
  posicaoAnterior: number | null;
}

/**
 * Linha do ranking pronta para o navegador: só dados simples, sem depender
 * do módulo de dados. É o que o ranking interativo e os destaques recebem.
 */
export interface LinhaVisivel {
  id: string;
  jogoId: JogoId;
  slug: string;
  nick: string;
  verificado: boolean;
  uf: string;
  fotoUrl: string | null;
  faccao: string;
  corFaccao: string;
  posicao: number;
  posicaoAnterior: number | null;
  elo: number;
  mundial: number | null;
  variacaoPosicao: number;
  variacaoElo: number;
  novo: boolean;
  semHistorico: boolean;
  /** Perfil do jogador no site de referência do jogo; null se não houver id que sirva. */
  perfilExterno: { site: string; url: string } | null;
  /** ELO ao longo do período, do mais antigo ao atual (para o mini gráfico). */
  serie: number[];
  /**
   * WC3: outras raças do jogador, para ele aparecer também no filtro de cada uma, com a variação
   * do MMR dessa raça no período (null quando não há o MMR dela no início do período) e a série.
   */
  outras?: { faccao: string; cor: string; elo: number; variacaoElo: number | null; serie: number[] }[];
}

/** O mínimo que o cálculo de destaques precisa de uma linha. */
export interface ComVariacao {
  novo: boolean;
  semHistorico?: boolean;
  variacaoPosicao: number;
  variacaoElo: number;
}

export interface Destaques<T extends ComVariacao = LinhaRanking> {
  maiorAlta: T | null;
  maiorQueda: T | null;
  maisElo: T | null;
  estreante: T | null;
  /** null quando o jogo ainda não tem dados. */
  lider: T | null;
}
