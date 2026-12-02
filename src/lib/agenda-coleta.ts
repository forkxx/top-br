// Coleta sincronizada: todos os jogos são coletados juntos, na mesma execução, uma vez por
// "horário de coleta" (blocos de HORAS_ENTRE_COLETAS horas contados a partir de 00:00 UTC).
// O workflow é chamado de 30 em 30 min (cron do GitHub e agendador de fora); a primeira chamada
// de cada horário coleta todos os jogos e publica uma vez só, com um único horário de dados.
// As outras chamadas do mesmo horário só tentam de novo o jogo que falhou (ver scripts/coletar.ts).
// Este arquivo é lido também pelos scripts em Node: sem imports com "@/".

import type { JogoId } from "./tipos";

/** De quanto em quanto tempo (horas) todos os jogos são coletados juntos. Divisor de 24. */
export const HORAS_ENTRE_COLETAS: number = 3;

/** Mantido para quem ainda pergunta por jogo: com a coleta sincronizada é o mesmo para todos. */
export const HORAS_ENTRE_COLETAS_POR_JOGO: Record<JogoId, number> = {
  aoe4: HORAS_ENTRE_COLETAS,
  sc2: HORAS_ENTRE_COLETAS,
  aoe2: HORAS_ENTRE_COLETAS,
  aom: HORAS_ENTRE_COLETAS,
  wc3: HORAS_ENTRE_COLETAS,
};

const BLOCO_MS = HORAS_ENTRE_COLETAS * 3_600_000;

/** Início do horário de coleta que contém `t` (ms). */
export function inicioDoHorario(t: number): number {
  return Math.floor(t / BLOCO_MS) * BLOCO_MS;
}

/** Início do próximo horário de coleta depois de `t` (ms). */
export function proximoHorario(t: number): number {
  return inicioDoHorario(t) + BLOCO_MS;
}

/** O jogo ainda não foi coletado no horário atual? */
export function pendenteNoHorario(ultimoSucesso: string | null | undefined, agora: number): boolean {
  if (!ultimoSucesso) return true;
  return new Date(ultimoSucesso).getTime() < inicioDoHorario(agora);
}

/** Texto curto do ritmo, para as páginas. */
export const TEXTO_RITMO = HORAS_ENTRE_COLETAS === 1 ? "de hora em hora" : `a cada ${HORAS_ENTRE_COLETAS} horas`;
