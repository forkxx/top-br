// De quanto em quanto tempo cada jogo é coletado (o workflow de coleta roda duas vezes por hora
// e cada jogo só é coletado quando já passou o intervalo dele; ver scripts/coletar.ts).
// AoE4 e SC2 são baratos de coletar (7,5 s e 38,5 s em 30/11/2026) e a CBSC2 atualiza o MMR
// de hora em hora; WC3, AoE2 e AoM leem milhares de posições e ficam a cada 3 horas.
// Este arquivo é lido também pelos scripts em Node: sem imports com "@/".

import type { JogoId } from "./tipos";

export const HORAS_ENTRE_COLETAS_POR_JOGO: Record<JogoId, number> = { aoe4: 1, sc2: 1, aoe2: 3, aom: 3, wc3: 3 };

/** Maior intervalo entre coletas (horas), para textos e previsões gerais. */
export const HORAS_ENTRE_COLETAS = Math.max(...Object.values(HORAS_ENTRE_COLETAS_POR_JOGO));

/** Menor intervalo entre coletas (horas). */
export const MENOR_INTERVALO_COLETA = Math.min(...Object.values(HORAS_ENTRE_COLETAS_POR_JOGO));
