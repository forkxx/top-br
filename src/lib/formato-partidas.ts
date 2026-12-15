// Partidas 1v1 das contas brasileiras, com o adversário e o ELO ganho ou perdido em cada uma
// (dados/partidas/<jogo>.json, gravado por scripts/partidas.ts). Daqui saem o "Mais ganhou ELO
// contra" e o "Mais perdeu ELO contra" do perfil e o cartão "Nêmesis".
// Usado pelos scripts de coleta e pelo site: sem imports com "@/" e sem acesso a arquivos.

import type { JogoId } from "./tipos";

/** Uma partida: [início em segundos Unix, índice do adversário em `rivais`, ELO ganho (+) ou perdido (−), 1 = vitória]. */
export type PartidaGuardada = [t: number, rival: number, delta: number, venceu: 0 | 1];

export interface PartidasDaConta {
  /** Vitórias + derrotas da conta no ranking na última consulta: só muda quando ela jogou. */
  vd: number;
  /** Última consulta das partidas desta conta. */
  checadoEm: string;
  /**
   * Desde quando o histórico guardado está completo (ISO). null enquanto nada foi lido. Quando a
   * busca para trás chega ao começo do histórico da fonte, fica com a data da primeira partida.
   */
  desde: string | null;
  /** A busca para trás chegou ao fim (todo o histórico que a fonte guarda). */
  completo?: boolean;
  /** Estado da busca para trás (WC3: próxima temporada; AoE4: próxima página). */
  fundo?: { temporada?: number; pagina?: number };
  /** Partidas, da mais antiga para a mais recente. */
  p: PartidaGuardada[];
}

export interface ArquivoPartidas {
  jogo: JogoId;
  fonte: string;
  atualizadoEm: string;
  /** Adversários: [id na fonte, nick, país em minúsculas ou null]. */
  rivais: [id: string, nick: string, pais: string | null][];
  /** Chave: idExterno da conta brasileira. */
  contas: Record<string, PartidasDaConta>;
  /** AoE2/AoM: tipo de partida (matchtype_id) do 1v1 ranqueado, calibrado pela própria coleta. */
  tipoPartida?: number;
}

/** Períodos do confronto: 24 horas, 48 horas, 7 dias, 30 dias, 1 ano e todo o histórico guardado. */
export type PeriodoConfronto = "24h" | "48h" | "7d" | "30d" | "1a" | "tudo";

export const PERIODOS_CONFRONTO: { id: PeriodoConfronto; rotulo: string; curto: string; dias: number | null }[] = [
  { id: "24h", rotulo: "24 horas", curto: "Dia", dias: 1 },
  { id: "48h", rotulo: "48 horas", curto: "48 h", dias: 2 },
  { id: "7d", rotulo: "7 dias", curto: "Semana", dias: 7 },
  { id: "30d", rotulo: "30 dias", curto: "Mês", dias: 30 },
  { id: "1a", rotulo: "1 ano", curto: "Ano", dias: 365 },
  { id: "tudo", rotulo: "Todo o histórico", curto: "Tudo", dias: null },
];

export interface Confronto {
  /** Índice do adversário em `rivais`. */
  rival: number;
  /** Soma do ELO ganho (+) ou perdido (−) contra esse adversário no período. */
  saldo: number;
  vitorias: number;
  derrotas: number;
}

/** Confrontos da conta no período, por adversário (partidas com início em `desdeS` ou depois). */
export function confrontos(partidas: PartidaGuardada[], desdeS: number): Confronto[] {
  const mapa = new Map<number, Confronto>();
  for (const [t, rival, delta, venceu] of partidas) {
    if (t < desdeS) continue;
    let c = mapa.get(rival);
    if (!c) mapa.set(rival, (c = { rival, saldo: 0, vitorias: 0, derrotas: 0 }));
    c.saldo += delta;
    if (venceu) c.vitorias++;
    else c.derrotas++;
  }
  return [...mapa.values()];
}

const partidasDe = (c: Confronto) => c.vitorias + c.derrotas;

/** Quem mais deu ELO (saldo positivo, do maior para o menor) e quem mais tirou (saldo negativo, do pior para o menos pior). */
export function extremos(lista: Confronto[], max = 3): { ganhou: Confronto[]; perdeu: Confronto[] } {
  const ganhou = lista.filter((c) => c.saldo > 0).sort((a, b) => b.saldo - a.saldo || partidasDe(a) - partidasDe(b)).slice(0, max);
  const perdeu = lista.filter((c) => c.saldo < 0).sort((a, b) => a.saldo - b.saldo || partidasDe(a) - partidasDe(b)).slice(0, max);
  return { ganhou, perdeu };
}
