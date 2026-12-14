// Painel "Hoje": resumo das últimas 24 horas de cada jogo (maior alta, maior queda,
// quem entrou e quem saiu do top 15). Só usa a comparação de 24 h que o site já faz:
// sem coleta perto de 24 h atrás, o painel do jogo fica vazio e diz por quê.

import { CONTAS, JOGADORES, infoDoSnapshot, snapshotsDoJogo } from "./dados";
import { TAMANHO_VARIACOES, paraVisivel, rankingDoJogo, rankingVisivel, snapshotAtual, snapshotInicioPeriodo, temHistorico } from "./ranking";
import type { JogoId, LinhaRanking, LinhaVisivel, Periodo } from "./tipos";

/** O corte do "top" no painel (o mesmo dos cartões de ranking). */
export const TOP_HOJE = 15;

/**
 * Pesos da pontuação de "Mais agitado do dia" (ordem dos cartões do painel Hoje e selo).
 * Ajuste aqui: o resto do site lê só a pontuação final.
 */
export const PESOS_AGITACAO = {
  /** Cada jogador que entrou ou saiu do top 15. */
  entradaOuSaidaTop: 10,
  /** Cada posição trocada por quem estava no top 15 antes e continua nele. */
  posicaoNoTop: 3,
  /** Cada posição trocada no ranking inteiro (top 100), por quem tem histórico. */
  posicaoNoRanking: 0.2,
  /** Cada jogador que subiu no ranking. */
  subiu: 0.5,
} as const;

export interface SaiuDoTop {
  slug: string;
  nick: string;
  /** Posição no início das 24 h. */
  antes: number;
  /** Posição agora; null se não aparece mais no ranking coletado. */
  agora: number | null;
}

export interface TemporadaNova {
  /** Como a fonte chama a temporada (ex.: "15"). */
  temporada: string;
  /** Primeira coleta da temporada nova (ISO). */
  inicio: string;
  /** Brasileiros já ranqueados na temporada nova (coleta atual). */
  jogadores: number;
}

/** A coleta atual é de uma temporada diferente da anterior e ainda não há 24 h de coletas dela? */
function temporadaNovaDo(jogoId: JogoId): TemporadaNova | null {
  const lista = snapshotsDoJogo(jogoId);
  const atual = lista[lista.length - 1];
  const temporada = atual ? infoDoSnapshot(atual.id)?.temporada ?? null : null;
  if (!atual || !temporada) return null;
  let i = lista.length - 1;
  while (i > 0 && infoDoSnapshot(lista[i - 1].id)?.temporada === temporada) i--;
  const anterior = i > 0 ? infoDoSnapshot(lista[i - 1].id)?.temporada ?? null : null;
  if (!anterior || anterior === temporada) return null;
  return { temporada, inicio: lista[i].coletadoEm, jogadores: atual.entradas.length };
}

export interface ResumoHoje {
  jogoId: JogoId;
  /** Janela do resumo: 24 h no painel Hoje; o relatório da semana e do mês usam 7d e 30d. */
  periodo: Periodo;
  /** false quando ainda não há coleta de 24 h atrás para comparar. */
  temDados: boolean;
  /** Primeira coleta disponível do jogo (para o aviso de estado vazio). */
  primeiraColeta: string | null;
  /**
   * Temporada que começou há menos de 24 h (ranking zerado na fonte): a comparação de 24 h não
   * cruza temporadas, então o jogo fica sem dados até ter 24 h de coletas da temporada nova.
   */
  temporadaNova: TemporadaNova | null;
  /** Coleta usada como início da janela e a atual (ISO). */
  desde: string | null;
  ate: string | null;
  maiorAlta: LinhaVisivel | null;
  maiorQueda: LinhaVisivel | null;
  maisElo: LinhaVisivel | null;
  /** Quem mais perdeu ELO/MMR no período, entre todos os BRs com histórico (o espelho de maisElo). */
  menosElo: LinhaVisivel | null;
  /** Quem mais venceu no período (vitórias novas desde a coleta do início), entre todos os BRs com histórico. */
  maisVitorias: { l: LinhaVisivel; vitorias: number; derrotas: number } | null;
  entraram: LinhaVisivel[];
  sairam: SaiuDoTop[];
  /** Quantos jogadores (com histórico) subiram, caíram e ficaram na mesma posição nas 24 h. */
  subiram: number;
  cairam: number;
  iguais: number;
  /** Soma das posições trocadas (|variação|) nas 24 h: mede o quanto o ranking mexeu. */
  giro: number;
  /** Posições trocadas por quem estava no top 15 antes e continua nele. */
  giroNoTop: number;
  /** Pontuação de agitação (ver PESOS_AGITACAO); 0 sem dados. */
  agitacao: number;
}

/** Pontuação de "Mais agitado do dia" a partir de um resumo. Arredondada a uma casa. */
export function pontuacaoAgitacao(r: Pick<ResumoHoje, "entraram" | "sairam" | "giroNoTop" | "giro" | "subiram">): number {
  const p = PESOS_AGITACAO;
  const total =
    (r.entraram.length + r.sairam.length) * p.entradaOuSaidaTop +
    r.giroNoTop * p.posicaoNoTop +
    r.giro * p.posicaoNoRanking +
    r.subiram * p.subiu;
  return Math.round(total * 10) / 10;
}

const contaPorId = new Map(CONTAS.map((c) => [c.id, c]));
const jogadorPorId = new Map(JOGADORES.map((j) => [j.id, j]));

/** Resumo do jogo no período (padrão: as últimas 24 h do painel Hoje). Na semana e no mês a janela pode ser parcial (ver janelaDoPeriodo). */
export function resumoHoje(jogoId: JogoId, periodo: Periodo = "24h"): ResumoHoje {
  const lista = snapshotsDoJogo(jogoId);
  const base: ResumoHoje = {
    jogoId,
    periodo,
    temDados: false,
    primeiraColeta: lista[0]?.coletadoEm ?? null,
    temporadaNova: null,
    desde: null,
    ate: snapshotAtual(jogoId)?.coletadoEm ?? null,
    maiorAlta: null,
    maiorQueda: null,
    maisElo: null,
    menosElo: null,
    maisVitorias: null,
    entraram: [],
    sairam: [],
    subiram: 0,
    cairam: 0,
    iguais: 0,
    giro: 0,
    giroNoTop: 0,
    agitacao: 0,
  };
  if (!temHistorico(jogoId, periodo)) return { ...base, temporadaNova: temporadaNovaDo(jogoId) };
  const inicio = snapshotInicioPeriodo(jogoId, periodo)!;
  const atual = snapshotAtual(jogoId)!;
  const linhas = rankingVisivel(jogoId, periodo);
  const veteranos = linhas.filter((l) => !l.novo && !l.semHistorico);
  const melhor = (f: (l: LinhaVisivel) => number) =>
    veteranos.reduce<LinhaVisivel | null>((m, l) => (m === null || f(l) > f(m) ? l : m), null);
  const alta = melhor((l) => l.variacaoPosicao);
  const queda = melhor((l) => -l.variacaoPosicao);
  // Mais ELO/MMR ganho: entre todos os BRs (TAMANHO_VARIACOES); as subidas e quedas de posição ficam no top 100.
  // Menos ELO/MMR: o mesmo universo, quem mais perdeu.
  const comHistorico = rankingDoJogo(jogoId, periodo, TAMANHO_VARIACOES).filter((l) => !l.novo && !l.semHistorico);
  const eloCru = comHistorico.reduce<LinhaRanking | null>((m, l) => (m === null || l.variacaoElo > m.variacaoElo ? l : m), null);
  const menosCru = comHistorico.reduce<LinhaRanking | null>((m, l) => (m === null || l.variacaoElo < m.variacaoElo ? l : m), null);
  const elo = eloCru ? paraVisivel(eloCru, periodo) : null;
  const menos = menosCru ? paraVisivel(menosCru, periodo) : null;
  // Mais vitórias: vitórias e derrotas novas desde o início da janela (contadores que voltam para trás, como em correções da fonte, ficam de fora).
  const inicioPorConta = new Map(inicio.entradas.map((e) => [e.contaId, e]));
  let vit: { l: LinhaRanking; vitorias: number; derrotas: number } | null = null;
  for (const l of comHistorico) {
    const antes = inicioPorConta.get(l.conta.id);
    if (!antes) continue;
    const v = l.atual.vitorias - antes.vitorias;
    const d = l.atual.derrotas - antes.derrotas;
    if (v <= 0 || d < 0) continue;
    if (!vit || v > vit.vitorias || (v === vit.vitorias && d < vit.derrotas)) vit = { l, vitorias: v, derrotas: d };
  }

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

  const resumo: ResumoHoje = {
    ...base,
    temDados: true,
    desde: inicio.coletadoEm,
    maiorAlta: alta && alta.variacaoPosicao > 0 ? alta : null,
    maiorQueda: queda && queda.variacaoPosicao < 0 ? queda : null,
    maisElo: elo && elo.variacaoElo > 0 ? elo : null,
    menosElo: menos && menos.variacaoElo < 0 ? menos : null,
    maisVitorias: vit ? { l: paraVisivel(vit.l, periodo), vitorias: vit.vitorias, derrotas: vit.derrotas } : null,
    entraram,
    sairam,
    subiram: veteranos.filter((l) => l.variacaoPosicao > 0).length,
    cairam: veteranos.filter((l) => l.variacaoPosicao < 0).length,
    iguais: veteranos.filter((l) => l.variacaoPosicao === 0).length,
    giro: veteranos.reduce((s, l) => s + Math.abs(l.variacaoPosicao), 0),
    giroNoTop: veteranos
      .filter((l) => l.posicao <= TOP_HOJE && l.posicaoAnterior !== null && l.posicaoAnterior <= TOP_HOJE)
      .reduce((s, l) => s + Math.abs(l.variacaoPosicao), 0),
  };
  return { ...resumo, agitacao: pontuacaoAgitacao(resumo) };
}
