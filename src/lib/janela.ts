// Janela real de comparação de um período. Enquanto o histórico não cobre os 7 (ou 30) dias inteiros,
// a semana e o mês comparam com a coleta mais antiga disponível (da mesma temporada) e os cartões
// dizem o período de verdade: "desde 28/11 · 4 dias". Módulo puro (serve ao build e ao navegador).

import { diaMes } from "./formato";
import type { Periodo } from "./tipos";

export interface JanelaPeriodo {
  /** Horário (ISO) da coleta usada como início da comparação. */
  desde: string;
  /** Horas entre essa coleta e a mais recente. */
  horas: number;
  /** true quando o histórico ainda não cobre o período inteiro. */
  parcial: boolean;
}

/** "4 dias", "1 dia" ou, com menos de um dia e meio, "14 h". */
export function duracaoTexto(horas: number): string {
  if (horas < 36) return `${Math.max(1, Math.round(horas))} h`;
  const dias = Math.round(horas / 24);
  return `${dias} ${dias === 1 ? "dia" : "dias"}`;
}

/** "desde 28/11 · 4 dias" (null quando a janela é completa ou não existe). */
export function rotuloJanela(j: JanelaPeriodo | null | undefined): string | null {
  return j?.parcial ? `desde ${diaMes(new Date(j.desde))} · ${duracaoTexto(j.horas)}` : null;
}

/** Para legendas: "desde 28/11 (4 dias de histórico; a semana vai se completando)" ou o texto normal do período. */
export function textoJanela(periodo: Periodo, j: JanelaPeriodo | null | undefined, textoNormal: string): string {
  if (!j?.parcial) return textoNormal;
  const resto = periodo === "30d" ? "o mês vai se completando" : "a semana vai se completando";
  return `desde ${diaMes(new Date(j.desde))} (${duracaoTexto(j.horas)} de histórico; ${resto})`;
}

/**
 * Vários jogos juntos (cartões gerais): o início mais antigo entre as janelas parciais, e se os
 * inícios caem em dias diferentes. null quando todas as janelas são completas.
 */
export function janelaGeral(janelas: (JanelaPeriodo | null | undefined)[]): { desde: string; horas: number; mista: boolean } | null {
  const parciais = janelas.filter((j): j is JanelaPeriodo => !!j?.parcial);
  if (!parciais.length) return null;
  const maisAntiga = parciais.reduce((a, b) => (a.desde <= b.desde ? a : b));
  const dias = new Set(janelas.filter((j): j is JanelaPeriodo => !!j).map((j) => (j.parcial ? diaMes(new Date(j.desde)) : "completo")));
  return { desde: maisAntiga.desde, horas: maisAntiga.horas, mista: dias.size > 1 };
}
