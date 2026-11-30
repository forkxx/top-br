// Painel "Hoje": resumo das últimas 24 horas de cada jogo (maior alta, maior queda,
// quem entrou e quem saiu do top 15). Só usa a comparação de 24 h que o site já faz:
// sem coleta perto de 24 h atrás, o painel do jogo fica vazio e diz por quê.

import { CONTAS, JOGADORES, snapshotsDoJogo } from "./dados";
import { rankingVisivel, snapshotAtual, snapshotInicioPeriodo, temHistorico } from "./ranking";
import type { JogoId, LinhaVisivel } from "./tipos";

/** O corte do "top" no painel (o mesmo dos cartões de ranking). */
export const TOP_HOJE = 15;

export interface SaiuDoTop {
  slug: string;
  nick: string;
  /** Posição no início das 24 h. */
  antes: number;
  /** Posição agora; null se não aparece mais no ranking coletado. */
  agora: number | null;
}

export interface ResumoHoje {
  jogoId: JogoId;
  /** false quando ainda não há coleta de 24 h atrás para comparar. */
  temDados: boolean;
  /** Primeira coleta disponível do jogo (para o aviso de estado vazio). */
  primeiraColeta: string | null;
  /** Coleta usada como início da janela e a atual (ISO). */
  desde: string | null;
  ate: string | null;
  maiorAlta: LinhaVisivel | null;
  maiorQueda: LinhaVisivel | null;
  maisElo: LinhaVisivel | null;
  entraram: LinhaVisivel[];
  sairam: SaiuDoTop[];
  /** Quantos jogadores (com histórico) subiram, caíram e ficaram na mesma posição nas 24 h. */
  subiram: number;
  cairam: number;
  iguais: number;
  /** Soma das posições trocadas (|variação|) nas 24 h: mede o quanto o ranking mexeu. */
  giro: number;
}

const contaPorId = new Map(CONTAS.map((c) => [c.id, c]));
const jogadorPorId = new Map(JOGADORES.map((j) => [j.id, j]));

export function resumoHoje(jogoId: JogoId): ResumoHoje {
  const lista = snapshotsDoJogo(jogoId);
  const base: ResumoHoje = {
    jogoId,
    temDados: false,
    primeiraColeta: lista[0]?.coletadoEm ?? null,
    desde: null,
    ate: snapshotAtual(jogoId)?.coletadoEm ?? null,
    maiorAlta: null,
    maiorQueda: null,
    maisElo: null,
    entraram: [],
    sairam: [],
    subiram: 0,
    cairam: 0,
    iguais: 0,
    giro: 0,
  };
  if (!temHistorico(jogoId, "24h")) return base;
  const inicio = snapshotInicioPeriodo(jogoId, "24h")!;
  const atual = snapshotAtual(jogoId)!;
  const linhas = rankingVisivel(jogoId, "24h");
  const veteranos = linhas.filter((l) => !l.novo && !l.semHistorico);
  const melhor = (f: (l: LinhaVisivel) => number) =>
    veteranos.reduce<LinhaVisivel | null>((m, l) => (m === null || f(l) > f(m) ? l : m), null);
  const alta = melhor((l) => l.variacaoPosicao);
  const queda = melhor((l) => -l.variacaoPosicao);
  const elo = melhor((l) => l.variacaoElo);

  const entraram = linhas.filter((l) => l.posicao <= TOP_HOJE && (l.posicaoAnterior === null || l.posicaoAnterior > TOP_HOJE));
  const agoraPorConta = new Map(atual.entradas.map((e) => [e.contaId, e.posicaoBR]));
  const sairam: SaiuDoTop[] = inicio.entradas
    .filter((e) => e.posicaoBR <= TOP_HOJE)
    .filter((e) => {
      const agora = agoraPorConta.get(e.contaId);
      return agora === undefined || agora > TOP_HOJE;
    })
    .map((e) => {
      const conta = contaPorId.get(e.contaId)!;
      return {
        slug: jogadorPorId.get(conta.jogadorId)!.slug,
        nick: conta.nickNoJogo,
        antes: e.posicaoBR,
        agora: agoraPorConta.get(e.contaId) ?? null,
      };
    });

  return {
    ...base,
    temDados: true,
    desde: inicio.coletadoEm,
    maiorAlta: alta && alta.variacaoPosicao > 0 ? alta : null,
    maiorQueda: queda && queda.variacaoPosicao < 0 ? queda : null,
    maisElo: elo && elo.variacaoElo > 0 ? elo : null,
    entraram,
    sairam,
    subiram: veteranos.filter((l) => l.variacaoPosicao > 0).length,
    cairam: veteranos.filter((l) => l.variacaoPosicao < 0).length,
    iguais: veteranos.filter((l) => l.variacaoPosicao === 0).length,
    giro: veteranos.reduce((s, l) => s + Math.abs(l.variacaoPosicao), 0),
  };
}
