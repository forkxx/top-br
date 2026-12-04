// Formato dos arquivos gravados pela coleta (pasta `dados/`).
// Usado pelos scripts de coleta (scripts/) e pelo site, que lê os JSON no build.

import type { JogoId } from "./tipos";

/** Uma conta como veio da fonte, já no nosso formato. */
export interface EntradaColetada {
  /** profile_id (AoE2, AoE4, AoM), BattleTag (WC3) ou "cbsc2-<userId>" (SC2: id de usuário na ladder da CBSC2). */
  idExterno: string;
  /** Id usado na URL do perfil na fonte, quando difere de `idExterno` (SC2: id do personagem do profissional). */
  idPerfil?: string;
  nick: string;
  elo: number;
  /** Posição no ranking mundial da fonte; null quando a fonte não informa. */
  posicaoMundial: number | null;
  vitorias: number;
  derrotas: number;
  /** País do perfil na fonte, em minúsculas ("br"); null se não informado. */
  pais: string | null;
  /** Raça, civilização ou deus mais usado, já em português; null se a fonte não informa. */
  faccao: string | null;
  /** URL da foto na fonte; null se não houver. */
  avatar: string | null;
  /** WC3: as outras raças da conta com MMR próprio (só as com o mínimo de partidas), da de maior MMR para a menor. */
  outrasRacas?: OutraRaca[];
  /** SC2: o MMR é de uma temporada anterior (a conta não jogou a atual). Perde para MMR desta temporada na regra de mesma pessoa. */
  temporadaAnterior?: boolean;
  /**
   * WC3: pontos de ranking da W3Champions (`rankingPoints` do ladder) da raça desta entrada. O site deles
   * mostra o nível como a parte inteira (63,7 = nível 63) e a barra como a parte fracionária (70%).
   */
  nivel?: number;
}

/** Uma raça secundária da conta, com o MMR e as partidas dessa raça na temporada. */
export interface OutraRaca {
  faccao: string;
  elo: number;
  vitorias: number;
  derrotas: number;
  /** WC3: nível da W3Champions (pontos de ranking) dessa raça. Gravado desde 04/12/2026; coletas anteriores não têm. */
  nivel?: number;
}

/** Uma coleta de um jogo: `dados/snapshots/<jogo>/<AAAA-MM-DDTHH>.json`. */
export interface SnapshotColetado {
  jogo: JogoId;
  modo: string;
  /** Temporada da fonte, quando existir. Variações entre temporadas diferentes não são comparadas. */
  temporada: string | null;
  /** ISO 8601 (UTC). */
  coletadoEm: string;
  fonte: string;
  /** true quando o snapshot foi reconstruído depois, a partir do histórico da fonte. */
  reconstruido?: boolean;
  entradas: EntradaColetada[];
}

/**
 * Top mundial de um jogo (todas as nacionalidades), com o país de cada conta como a fonte informa:
 * `dados/mundial/<jogo>.json`, regravado a cada coleta. Usado pelos cartões "Top 15 internacional".
 */
export interface TopoMundialColetado {
  jogo: JogoId;
  /** Fonte do top mundial (no SC2 é o SC2Pulse, diferente da fonte do ranking BR). */
  fonte: string;
  modo: string;
  temporada: string | null;
  /** ISO 8601 (UTC). */
  coletadoEm: string;
  /** Contas na ordem do ranking mundial; `posicaoMundial` é a posição nessa lista. */
  entradas: EntradaColetada[];
  /**
   * WC3: o top pela ordem da W3Champions (nível, ou seja, pontos de ranking), uma linha por conta com a
   * raça de maior nível. Desde 30/11/2026; coletas anteriores não têm.
   */
  porNivel?: EntradaColetada[];
}

/** Situação de cada fonte: `dados/estado.json`. */
export interface EstadoFonte {
  ultimaTentativa: string;
  ultimoSucesso: string | null;
  falhasSeguidas: number;
  ultimoErro: string | null;
  entradas: number;
  /** Total de contas BR no ranking segundo a fonte, quando ela informa (AoE4). A coleta pode ler só uma parte delas. */
  totalBr?: number;
  /** Medidas da última tentativa (desde 30/11/2026): duração e uso de rede da coleta do jogo. */
  duracaoS?: number;
  chamadas?: number;
  novasTentativas?: number;
  http429?: number;
  /** Respostas 304 (a fonte disse que não mudou e o corpo guardado foi reaproveitado). */
  naoMudou304?: number;
  /** KB recebidos (já descompactados). */
  kbBaixados?: number;
}

export type EstadoColeta = Partial<Record<JogoId, EstadoFonte>>;

/** Uma conta na lista curada. */
export interface ContaCurada {
  jogo: JogoId;
  /** profile_id (AoE2, AoE4, AoM) ou BattleTag (WC3), exatamente como na fonte. */
  idExterno: string;
}

/** Um jogador na lista curada (`dados/jogadores.json`). */
export interface JogadorCurado {
  /** Nome exibido no site. */
  nick: string;
  /** Opcional: URL do perfil. Padrão: derivado do nick. */
  slug?: string;
  /** Sigla do estado, opcional. */
  uf?: string;
  /** Foto opcional. Sem ela, o site usa a foto da fonte (se houver) ou o ícone de interrogação. */
  fotoUrl?: string;
  contas: ContaCurada[];
}

/** A lista curada inteira (`dados/jogadores.json`). */
export interface ListaCurada {
  /**
   * Quem entra no ranking:
   * - "pais": todo mundo com país BR no perfil da fonte, mais quem está em `jogadores`, menos `excluir`;
   * - "lista": só quem está em `jogadores`.
   */
  regra: "pais" | "lista";
  jogadores: JogadorCurado[];
  excluir: (ContaCurada & { motivo?: string })[];
  /**
   * Contas da mesma pessoa no mesmo jogo: fica só a de ELO mais alto na coleta mais recente em que
   * cada uma apareceu; as outras saem como se estivessem em `excluir` (ranking, perfis, cartões e
   * mundial). Se a conta que hoje está abaixo passar a outra, ela é que passa a aparecer.
   * `nick` (opcional) é o nick principal da pessoa: a conta que ficar aparece com ele no site,
   * nos cartões e nas animações, qualquer que seja o nick dela no jogo.
   */
  mesmaPessoa?: { jogo: ContaCurada["jogo"]; contas: string[]; nick?: string; motivo?: string }[];
  /**
   * País corrigido à mão (código ISO de 2 letras, minúsculo) para contas cujo país na fonte está
   * errado. Vale sobre qualquer coleta, inclusive as antigas do histórico: top mundial, cartões e
   * animações internacionais.
   */
  paisCorrigido?: (ContaCurada & { pais: string; motivo?: string })[];
}
