// Cálculo do ranking e das variações a partir dos snapshots.
// Regra da documentação: variação de posição = posição anterior − posição atual
// (positivo = subiu) e variação de ELO = ELO atual − ELO anterior, sempre contra
// o snapshot mais próximo do início da janela escolhida.

import { CONTAS, JOGADORES, partidasFicticias, snapshotsDoJogo } from "./dados-ficticios";
import { destaquesDoRanking as calcularDestaques } from "./destaques";
import { corDaFaccao } from "./faccoes";
import { JOGOS, PERIODOS, infoPeriodo } from "./jogos";
import type {
  Conta,
  Destaques,
  EntradaRanking,
  Jogador,
  JogoId,
  LinhaRanking,
  LinhaVisivel,
  Periodo,
  Snapshot,
} from "./tipos";

/** Quantos jogadores o ranking mostra (pergunta em aberto: 20, 50 ou 100). */
export const TAMANHO_TOP = 50;

const contaPorId = new Map(CONTAS.map((c) => [c.id, c]));
const jogadorPorId = new Map(JOGADORES.map((j) => [j.id, j]));

export function snapshotAtual(jogoId: JogoId): Snapshot {
  const lista = snapshotsDoJogo(jogoId);
  return lista[lista.length - 1];
}

/** Snapshot mais próximo do início da janela do período. */
export function snapshotInicioPeriodo(jogoId: JogoId, periodo: Periodo): Snapshot {
  const lista = snapshotsDoJogo(jogoId);
  const alvo = new Date(snapshotAtual(jogoId).coletadoEm).getTime() - infoPeriodo(periodo).horas * 3600_000;
  let melhor = lista[0];
  for (const s of lista) {
    if (Math.abs(new Date(s.coletadoEm).getTime() - alvo) < Math.abs(new Date(melhor.coletadoEm).getTime() - alvo)) {
      melhor = s;
    }
  }
  return melhor;
}

export function rankingDoJogo(jogoId: JogoId, periodo: Periodo): LinhaRanking[] {
  const atual = snapshotAtual(jogoId);
  const anterior = snapshotInicioPeriodo(jogoId, periodo);
  const antes = new Map(anterior.entradas.map((e) => [e.contaId, e]));
  return atual.entradas.slice(0, TAMANHO_TOP).map((entrada) => {
    const conta = contaPorId.get(entrada.contaId)!;
    const jogador = jogadorPorId.get(conta.jogadorId)!;
    const velha = antes.get(entrada.contaId);
    // Quem estava fora do top no início do período conta como "novo".
    const novo = !velha || velha.posicaoBR > TAMANHO_TOP;
    return {
      conta,
      jogador,
      atual: entrada,
      variacaoPosicao: velha ? velha.posicaoBR - entrada.posicaoBR : 0,
      variacaoElo: velha ? entrada.elo - velha.elo : 0,
      novo,
      posicaoAnterior: velha ? velha.posicaoBR : null,
    };
  });
}

export function destaquesDoRanking(linhas: LinhaRanking[]): Destaques {
  return calcularDestaques(linhas);
}

/** Quantos brasileiros aparecem na coleta mais recente do jogo. */
export function totalRastreado(jogoId: JogoId): number {
  return snapshotAtual(jogoId).entradas.length;
}

/** Até `max` pontos de ELO da conta entre o início do período e agora. */
export function serieDaConta(contaId: string, jogoId: JogoId, periodo: Periodo, max = 32): number[] {
  const lista = snapshotsDoJogo(jogoId);
  const inicio = snapshotInicioPeriodo(jogoId, periodo);
  const janela = lista.slice(lista.indexOf(inicio));
  const pontos: number[] = [];
  for (const s of janela) {
    const e = s.entradas.find((x) => x.contaId === contaId);
    if (e) pontos.push(e.elo);
  }
  if (pontos.length <= max) return pontos;
  // Reduz mantendo o primeiro e o último ponto.
  return Array.from({ length: max }, (_, i) => pontos[Math.round((i * (pontos.length - 1)) / (max - 1))]);
}

export function paraVisivel(l: LinhaRanking, periodo: Periodo): LinhaVisivel {
  return {
    id: l.conta.id,
    jogoId: l.conta.jogoId,
    slug: l.jogador.slug,
    nick: l.conta.nickNoJogo,
    verificado: l.jogador.verificado,
    uf: l.jogador.uf,
    fotoUrl: l.jogador.fotoUrl,
    faccao: l.conta.faccaoPrincipal,
    corFaccao: corDaFaccao(l.conta.jogoId, l.conta.faccaoPrincipal),
    posicao: l.atual.posicaoBR,
    posicaoAnterior: l.posicaoAnterior,
    elo: l.atual.elo,
    mundial: l.atual.posicaoMundial,
    variacaoPosicao: l.variacaoPosicao,
    variacaoElo: l.variacaoElo,
    novo: l.novo,
    serie: serieDaConta(l.conta.id, l.conta.jogoId, periodo),
  };
}

export function rankingVisivel(jogoId: JogoId, periodo: Periodo): LinhaVisivel[] {
  return rankingDoJogo(jogoId, periodo).map((l) => paraVisivel(l, periodo));
}

/** O ranking do jogo nos três períodos, para trocar de período sem recarregar. */
export function rankingPorPeriodo(jogoId: JogoId): Record<Periodo, LinhaVisivel[]> {
  return Object.fromEntries(PERIODOS.map((p) => [p.id, rankingVisivel(jogoId, p.id)])) as Record<Periodo, LinhaVisivel[]>;
}

/** Destaques somando todos os jogos: quem mais subiu, caiu e ganhou ELO, e as estreias. */
export function destaquesGerais(periodo: Periodo) {
  const todas = JOGOS.flatMap((j) => rankingVisivel(j.id, periodo));
  const veteranos = todas.filter((l) => !l.novo);
  const ordenar = (f: (l: LinhaVisivel) => number) => veteranos.slice().sort((a, b) => f(b) - f(a));
  const alta = ordenar((l) => l.variacaoPosicao)[0];
  const queda = ordenar((l) => -l.variacaoPosicao)[0];
  const elo = ordenar((l) => l.variacaoElo)[0];
  return {
    maiorAlta: alta && alta.variacaoPosicao > 0 ? alta : null,
    maiorQueda: queda && queda.variacaoPosicao < 0 ? queda : null,
    maisElo: elo && elo.variacaoElo > 0 ? elo : null,
    estreantes: todas.filter((l) => l.novo).sort((a, b) => a.posicao - b.posicao),
  };
}

export function buscarJogadorPorSlug(slug: string): Jogador | undefined {
  return JOGADORES.find((j) => j.slug === slug);
}

export function contasDoJogador(jogadorId: string): Conta[] {
  const ordem = JOGOS.map((j) => j.id);
  return CONTAS.filter((c) => c.jogadorId === jogadorId).sort(
    (a, b) => ordem.indexOf(a.jogoId) - ordem.indexOf(b.jogoId),
  );
}

export interface PerfilConta {
  conta: Conta;
  atual: EntradaRanking | null;
  melhorPosicao: number | null;
  picoElo: number | null;
  /** ELO dos últimos 30 dias, um ponto por coleta. */
  historico: { coletadoEm: string; elo: number }[];
  variacao30d: number | null;
  partidas: ReturnType<typeof partidasFicticias>;
}

export function perfilDaConta(conta: Conta): PerfilConta {
  const lista = snapshotsDoJogo(conta.jogoId);
  const inicio = snapshotInicioPeriodo(conta.jogoId, "30d");
  const pontos: { coletadoEm: string; elo: number; posicao: number }[] = [];
  for (const s of lista) {
    const e = s.entradas.find((x) => x.contaId === conta.id);
    if (e) pontos.push({ coletadoEm: s.coletadoEm, elo: e.elo, posicao: e.posicaoBR });
  }
  const atual = lista[lista.length - 1].entradas.find((x) => x.contaId === conta.id) ?? null;
  const historico = pontos.filter((p) => p.coletadoEm >= inicio.coletadoEm).map(({ coletadoEm, elo }) => ({ coletadoEm, elo }));
  return {
    conta,
    atual,
    melhorPosicao: pontos.length ? Math.min(...pontos.map((p) => p.posicao)) : null,
    picoElo: pontos.length ? Math.max(...pontos.map((p) => p.elo)) : null,
    historico,
    variacao30d: historico.length > 1 && atual ? atual.elo - historico[0].elo : null,
    partidas: partidasFicticias(conta),
  };
}

export function dataDaColeta(jogoId: JogoId): Date {
  return new Date(snapshotAtual(jogoId).coletadoEm);
}
