// Tipos que seguem o modelo de dados da documentação inicial:
// Jogo, Jogador, Conta, Snapshot e Entrada do ranking.
// Hoje tudo é preenchido por dados fictícios (src/lib/dados-ficticios.ts);
// no futuro, cada adaptador de fonte real vai produzir as mesmas estruturas.

export type JogoId = "wc3" | "aom" | "aoe2" | "aoe4";

export type Periodo = "24h" | "7d" | "30d";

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
  /** Fonte de dados prevista (ainda não verificada). */
  fonte: string;
  /** Como a comunidade chama a escolha do jogador: raça, deus, civilização. */
  rotuloFaccao: string;
  faccoes: string[];
  mapas: string[];
}

export interface Jogador {
  id: string;
  /** Usado na URL do perfil. */
  slug: string;
  nick: string;
  pais: "BR";
  /** Sigla do estado (UF). Fictícia por enquanto. */
  uf: string;
  /** Foto do jogador, quando a fonte fornecer. Sem foto, o avatar mostra as iniciais. */
  fotoUrl: string | null;
  verificado: boolean;
}

export interface Conta {
  id: string;
  jogadorId: string;
  jogoId: JogoId;
  /** BattleTag, Steam ID, profile_id etc. Fictício por enquanto. */
  idExterno: string;
  nickNoJogo: string;
  faccaoPrincipal: string;
}

export interface EntradaRanking {
  contaId: string;
  posicaoBR: number;
  posicaoMundial: number;
  elo: number;
  vitorias: number;
  derrotas: number;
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
  mundial: number;
  variacaoPosicao: number;
  variacaoElo: number;
  novo: boolean;
  /** ELO ao longo do período, do mais antigo ao atual (para o mini gráfico). */
  serie: number[];
}

/** O mínimo que o cálculo de destaques precisa de uma linha. */
export interface ComVariacao {
  novo: boolean;
  variacaoPosicao: number;
  variacaoElo: number;
}

export interface Destaques<T extends ComVariacao = LinhaRanking> {
  maiorAlta: T | null;
  maiorQueda: T | null;
  maisElo: T | null;
  estreante: T | null;
  lider: T;
}
