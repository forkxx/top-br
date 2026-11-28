// Últimas mudanças do ranking, calculadas comparando a coleta mais recente com a de 24 h
// atrás (ou, se ainda não houver histórico de 24 h, com a coleta anterior).
// Vira a faixa discreta que roda no topo da home e da página de cada jogo.

import { CONTAS, JOGADORES, snapshotsDoJogo } from "./dados";
import { JOGOS } from "./jogos";
import { TAMANHO_TOP, snapshotAtual, snapshotInicioPeriodo, temHistorico } from "./ranking";
import type { JogoId, Snapshot } from "./tipos";

export type TipoMudanca = "lider" | "passou" | "subiu" | "caiu" | "entrou" | "elo";

export interface Mudanca {
  id: string;
  jogoId: JogoId;
  tipo: TipoMudanca;
  nick: string;
  slug: string;
  posicao: number;
  /** Quem foi ultrapassado (no "passou") ou o antigo líder (no "lider"). */
  outroNick?: string;
  outroSlug?: string;
  /** Posições ganhas ou perdidas, ou pontos de ELO. */
  valor?: number;
  /** "em 24 h" ou "desde a coleta anterior". */
  janela: string;
}

const POR_JOGO = 4;

const contaPorId = new Map(CONTAS.map((c) => [c.id, c]));
const jogadorPorId = new Map(JOGADORES.map((j) => [j.id, j]));

function quem(contaId: string) {
  const c = contaPorId.get(contaId)!;
  return { nick: c.nickNoJogo, slug: jogadorPorId.get(c.jogadorId)!.slug };
}

function base(jogoId: JogoId): { snap: Snapshot; janela: string } | null {
  if (temHistorico(jogoId, "24h")) return { snap: snapshotInicioPeriodo(jogoId, "24h")!, janela: "em 24 h" };
  const lista = snapshotsDoJogo(jogoId);
  return lista.length > 1 ? { snap: lista[lista.length - 2], janela: "desde a coleta anterior" } : null;
}

export function mudancasDoJogo(jogoId: JogoId): Mudanca[] {
  const atual = snapshotAtual(jogoId);
  const b = base(jogoId);
  if (!atual || !b) return [];
  const { snap, janela } = b;
  const antes = new Map(snap.entradas.map((e) => [e.contaId, e]));
  const top = atual.entradas.slice(0, TAMANHO_TOP);
  const candidatos: { prioridade: number; m: Mudanca }[] = [];
  const add = (prioridade: number, m: Omit<Mudanca, "id" | "jogoId" | "janela">) =>
    candidatos.push({ prioridade, m: { ...m, id: `${jogoId}-${m.tipo}-${m.slug}`, jogoId, janela } });

  const liderAntes = snap.entradas[0];
  if (top[0] && liderAntes && top[0].contaId !== liderAntes.contaId) {
    const o = quem(liderAntes.contaId);
    add(1000, { tipo: "lider", ...quem(top[0].contaId), posicao: 1, outroNick: o.nick, outroSlug: o.slug });
  }

  for (const e of top) {
    const velha = antes.get(e.contaId);
    const eu = quem(e.contaId);
    if (!velha || velha.posicaoBR > TAMANHO_TOP) {
      if (e.posicaoBR <= 30) add(60 - e.posicaoBR, { tipo: "entrou", ...eu, posicao: e.posicaoBR });
      continue;
    }
    const d = velha.posicaoBR - e.posicaoBR;
    let contou = false;
    if (d > 0 && e.posicaoBR <= 20 && !(e.posicaoBR === 1 && candidatos.some((c) => c.m.tipo === "lider"))) {
      // Ultrapassados: estavam acima e agora estão abaixo. Cita o mais bem colocado.
      const passados = top.filter((o) => {
        const ov = antes.get(o.contaId);
        return ov && ov.posicaoBR < velha.posicaoBR && o.posicaoBR > e.posicaoBR;
      });
      const alvo = passados.sort((x, y) => antes.get(x.contaId)!.posicaoBR - antes.get(y.contaId)!.posicaoBR)[0];
      if (alvo) {
        const o = quem(alvo.contaId);
        add(80 - e.posicaoBR, { tipo: "passou", ...eu, posicao: e.posicaoBR, outroNick: o.nick, outroSlug: o.slug });
        contou = true;
      }
    }
    if (d >= 3 && !contou) add(30 + d, { tipo: "subiu", ...eu, posicao: e.posicaoBR, valor: d });
    if (d <= -3) add(20 - d, { tipo: "caiu", ...eu, posicao: e.posicaoBR, valor: -d });
    const ganho = e.elo - velha.elo;
    if (ganho >= 40 && !contou) add(20 + ganho / 10, { tipo: "elo", ...eu, posicao: e.posicaoBR, valor: ganho });
  }

  // Um evento por jogador, os mais importantes primeiro.
  const vistos = new Set<string>();
  return candidatos
    .sort((a, b2) => b2.prioridade - a.prioridade)
    .filter(({ m }) => (vistos.has(m.slug) ? false : (vistos.add(m.slug), true)))
    .slice(0, POR_JOGO)
    .map(({ m }) => m);
}

/** Mudanças dos quatro jogos, intercaladas (um de cada jogo por vez). */
export function mudancasGerais(): Mudanca[] {
  const listas = JOGOS.map((j) => mudancasDoJogo(j.id));
  const saida: Mudanca[] = [];
  for (let i = 0; i < POR_JOGO; i++) for (const l of listas) if (l[i]) saida.push(l[i]);
  return saida;
}
