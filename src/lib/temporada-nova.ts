// Virada de temporada: diz se o jogo começou uma temporada nova há pouco, para as capas
// mostrarem o selo "NOVA TEMPORADA". Lê os snapshots no build (módulo de dados).

import { infoDoSnapshot, snapshotsDoJogo } from "./dados";
import { infoPeriodo } from "./jogos";
import type { JogoId, Periodo } from "./tipos";

/** O selo de nova temporada fica no ar por pelo menos 7 dias (ou pela janela inteira do período, se for maior). */
const DIAS_TEMPORADA_NOVA = 7;

export interface TemporadaNova {
  temporada: string;
  inicio: Date;
}

/**
 * Temporada nova: a coleta mais recente é de uma temporada diferente de uma coleta anterior (as duas
 * com temporada informada) e a primeira coleta dessa temporada caiu dentro da janela do período (no
 * mínimo 7 dias). Some sozinho quando a temporada deixa de ser nova.
 */
export function temporadaNova(jogoId: JogoId, periodo: Periodo): TemporadaNova | null {
  const snaps = snapshotsDoJogo(jogoId);
  const atual = snaps[snaps.length - 1];
  const t = atual ? infoDoSnapshot(atual.id)?.temporada ?? null : null;
  if (!atual || !t) return null;
  let inicio: (typeof snaps)[number] | null = null;
  let virou = false;
  for (const s of snaps) {
    const ts = infoDoSnapshot(s.id)?.temporada ?? null;
    if (ts === t) inicio ??= s;
    else if (ts) {
      // Uma temporada informada diferente da atual: se vier depois do início achado, a atual recomeçou depois dela.
      inicio = null;
      virou = true;
    }
  }
  if (!virou || !inicio) return null;
  const janela = Math.max(DIAS_TEMPORADA_NOVA * 24, infoPeriodo(periodo).horas) * 3600_000;
  const comeco = new Date(inicio.coletadoEm);
  if (new Date(atual.coletadoEm).getTime() - comeco.getTime() > janela) return null;
  return { temporada: t, inicio: comeco };
}
