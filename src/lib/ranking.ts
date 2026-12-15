// Cálculo do ranking e das variações a partir dos snapshots.
// Regra da documentação: variação de posição = posição anterior − posição atual
// (positivo = subiu) e variação de ELO = ELO atual − ELO anterior, sempre contra
// o snapshot mais próximo do início da janela escolhida.

import { CONTAS, JOGADORES, infoDoSnapshot, snapshotsDoJogo } from "./dados";
import { destaquesDoRanking as calcularDestaques } from "./destaques";
import { corDaFaccao, faccaoVisivel } from "./faccoes";
import { JOGOS, PERIODOS, infoPeriodo } from "./jogos";
import type { JanelaPeriodo } from "./janela";
import { linksDaConta } from "./perfis-externos";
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

/** Quantos jogadores o ranking mostra no máximo (top 100; se a fonte tiver menos brasileiros, mostra todos). */
export const TAMANHO_TOP = 100;

/**
 * Ranking ampliado (pedido do Max: top 200): a tabela de cada jogo abre com o top 100 e o botão
 * "Mostrar mais" busca do 101 ao 200 sob demanda (/ranking-extra/<jogo>.json); a página Jogadores e a
 * busca mostram posição e rating até aqui.
 */
export const TAMANHO_AMPLIADO = 200;

/**
 * Até que posição BR entram os maiores ganhos e perdas de ELO/MMR: todos os brasileiros da coleta
 * (pedido do Max, 12/12/2026; antes era o top 200). A coleta já traz todos os BRs de cada jogo, então
 * isso não muda o tempo de coleta. Vale para os cartões "Quem subiu" e "Quem caiu", o "Mais ELO/MMR
 * ganho" do painel Hoje, do relatório do dia e dos destaques. O ranking exibido e as subidas e quedas
 * de posição continuam no top 100.
 */
export const TAMANHO_VARIACOES = Number.POSITIVE_INFINITY;

const contaPorId = new Map(CONTAS.map((c) => [c.id, c]));
const jogadorPorId = new Map(JOGADORES.map((j) => [j.id, j]));

export function snapshotAtual(jogoId: JogoId): Snapshot | undefined {
  const lista = snapshotsDoJogo(jogoId);
  return lista[lista.length - 1];
}

/** Menor janela parcial aceita na semana e no mês (com menos que isso, a comparação não diz nada). */
const MINIMO_PARCIAL_H = 12;

/** Snapshots da mesma temporada da coleta atual (snapshot sem temporada informada entra). */
function daTemporadaAtual(jogoId: JogoId): Snapshot[] {
  const lista = snapshotsDoJogo(jogoId);
  const atual = lista[lista.length - 1];
  const t = atual ? (infoDoSnapshot(atual.id)?.temporada ?? null) : null;
  if (!t) return lista;
  return lista.filter((s) => {
    const ts = infoDoSnapshot(s.id)?.temporada ?? null;
    return !ts || ts === t;
  });
}

/**
 * Snapshot mais próximo do início da janela do período, dentro da temporada atual. Quando o histórico
 * ainda não chega ao início da janela, é a coleta mais antiga da temporada (janela parcial).
 */
export function snapshotInicioPeriodo(jogoId: JogoId, periodo: Periodo): Snapshot | undefined {
  const lista = daTemporadaAtual(jogoId);
  const atual = snapshotAtual(jogoId);
  if (!atual || !lista.length) return undefined;
  const alvo = new Date(atual.coletadoEm).getTime() - infoPeriodo(periodo).horas * 3600_000;
  let melhor = lista[0];
  for (const s of lista) {
    if (Math.abs(new Date(s.coletadoEm).getTime() - alvo) < Math.abs(new Date(melhor.coletadoEm).getTime() - alvo)) {
      melhor = s;
    }
  }
  return melhor;
}

/**
 * Janela real de comparação do período. No 24h e no 48h precisa de uma coleta perto de 24 h / 48 h atrás
 * (folga de 6 h / 12 h). Na semana e no mês (pedido do Max), enquanto o histórico não cobre o período inteiro, vale a
 * coleta mais antiga da temporada atual, desde que tenha pelo menos 12 h: a janela fica parcial e os
 * cartões mostram o período de verdade ("desde 28/11 · 4 dias"). null = sem histórico para comparar.
 */
export function janelaDoPeriodo(jogoId: JogoId, periodo: Periodo): JanelaPeriodo | null {
  const atual = snapshotAtual(jogoId);
  const inicio = snapshotInicioPeriodo(jogoId, periodo);
  if (!atual || !inicio || inicio === atual) return null;
  const horasPeriodo = infoPeriodo(periodo).horas;
  const folga = Math.min(12, horasPeriodo / 4);
  const horas = (new Date(atual.coletadoEm).getTime() - new Date(inicio.coletadoEm).getTime()) / 3600_000;
  const completa = Math.abs(horas - horasPeriodo) <= folga;
  if (completa) return { desde: inicio.coletadoEm, horas, parcial: false };
  if (periodo === "24h" || periodo === "48h" || horas < MINIMO_PARCIAL_H || horas > horasPeriodo) return null;
  return { desde: inicio.coletadoEm, horas, parcial: true };
}

/** Há histórico para comparar no período (completo ou, na semana e no mês, parcial)? */
export function temHistorico(jogoId: JogoId, periodo: Periodo): boolean {
  return janelaDoPeriodo(jogoId, periodo) !== null;
}

/** Ranking do jogo no período até a posição `tamanho` (padrão: o top 100 exibido). */
export function rankingDoJogo(jogoId: JogoId, periodo: Periodo, tamanho: number = TAMANHO_TOP): LinhaRanking[] {
  const atual = snapshotAtual(jogoId);
  if (!atual) return [];
  const comparar = temHistorico(jogoId, periodo);
  const anterior = comparar ? snapshotInicioPeriodo(jogoId, periodo)! : null;
  const antes = new Map((anterior?.entradas ?? []).map((e) => [e.contaId, e]));
  return atual.entradas.slice(0, tamanho).map((entrada) => {
    const conta = contaPorId.get(entrada.contaId)!;
    const jogador = jogadorPorId.get(conta.jogadorId)!;
    const velha = antes.get(entrada.contaId);
    // Quem estava fora do top no início do período conta como "novo".
    const novo = comparar && (!velha || velha.posicaoBR > tamanho);
    return {
      conta,
      jogador,
      atual: entrada,
      variacaoPosicao: velha ? velha.posicaoBR - entrada.posicaoBR : 0,
      variacaoElo: velha ? entrada.elo - velha.elo : 0,
      novo,
      semHistorico: !comparar,
      posicaoAnterior: velha ? velha.posicaoBR : null,
    };
  });
}

export function destaquesDoRanking(linhas: LinhaRanking[]): Destaques {
  return calcularDestaques(linhas);
}

/** Quantos brasileiros aparecem na coleta mais recente do jogo. */
export function totalRastreado(jogoId: JogoId): number {
  return snapshotAtual(jogoId)?.entradas.length ?? 0;
}

/**
 * Até `max` pontos de ELO da conta entre o início do período e agora. Com `raca` (WC3), o MMR
 * dessa raça secundária, nas coletas que o trazem.
 */
export function serieDaConta(contaId: string, jogoId: JogoId, periodo: Periodo, max = 32, raca?: string): number[] {
  const lista = snapshotsDoJogo(jogoId);
  const inicio = snapshotInicioPeriodo(jogoId, periodo);
  const janela = inicio ? lista.slice(lista.indexOf(inicio)) : [];
  const pontos: number[] = [];
  for (const s of janela) {
    const e = s.entradas.find((x) => x.contaId === contaId);
    const elo = raca ? e?.outrasRacas?.find((o) => o.faccao === raca)?.elo : e?.elo;
    if (elo !== undefined) pontos.push(elo);
  }
  if (pontos.length <= max) return pontos;
  // Reduz mantendo o primeiro e o último ponto.
  return Array.from({ length: max }, (_, i) => pontos[Math.round((i * (pontos.length - 1)) / (max - 1))]);
}

/** Entradas da coleta do início do período, por conta (null sem histórico para comparar). */
const cacheInicio = new Map<string, Map<string, EntradaRanking> | null>();
function entradasDoInicio(jogoId: JogoId, periodo: Periodo): Map<string, EntradaRanking> | null {
  const k = `${jogoId}|${periodo}`;
  if (!cacheInicio.has(k)) {
    const s = temHistorico(jogoId, periodo) ? snapshotInicioPeriodo(jogoId, periodo) : undefined;
    cacheInicio.set(k, s ? new Map(s.entradas.map((e) => [e.contaId, e])) : null);
  }
  return cacheInicio.get(k)!;
}

/** Variação do MMR de uma raça secundária no período; null quando a coleta do início não tem essa raça. */
function variacaoDaOutra(l: LinhaRanking, periodo: Periodo, faccao: string, elo: number): number | null {
  const velha = entradasDoInicio(l.conta.jogoId, periodo)?.get(l.conta.id)?.outrasRacas?.find((o) => o.faccao === faccao);
  return velha ? elo - velha.elo : null;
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
    faccao: faccaoVisivel(l.conta.jogoId, l.conta.faccaoPrincipal),
    corFaccao: corDaFaccao(l.conta.jogoId, l.conta.faccaoPrincipal),
    posicao: l.atual.posicaoBR,
    posicaoAnterior: l.posicaoAnterior,
    elo: l.atual.elo,
    mundial: l.atual.posicaoMundial,
    variacaoPosicao: l.variacaoPosicao,
    variacaoElo: l.variacaoElo,
    novo: l.novo,
    semHistorico: l.semHistorico,
    perfilExterno: linksDaConta(l.conta)[0] ?? null,
    serie: serieDaConta(l.conta.id, l.conta.jogoId, periodo),
    ...(l.atual.outrasRacas?.length && faccaoVisivel(l.conta.jogoId, l.conta.faccaoPrincipal)
      ? {
          outras: l.atual.outrasRacas.map((r) => ({
            faccao: r.faccao,
            cor: corDaFaccao(l.conta.jogoId, r.faccao),
            elo: r.elo,
            variacaoElo: variacaoDaOutra(l, periodo, r.faccao, r.elo),
            serie: serieDaConta(l.conta.id, l.conta.jogoId, periodo, 32, r.faccao),
          })),
        }
      : {}),
  };
}

export function rankingVisivel(jogoId: JogoId, periodo: Periodo, tamanho: number = TAMANHO_TOP): LinhaVisivel[] {
  return rankingDoJogo(jogoId, periodo, tamanho).map((l) => paraVisivel(l, periodo));
}

/**
 * Quem mais ganhou ELO/MMR no período entre todos os BRs (TAMANHO_VARIACOES); null se ninguém ganhou ou
 * não há histórico. Escolhe sobre as linhas cruas e só monta a linha visível (com a série) do vencedor:
 * com todos os BRs (1.600 no AoE2), montar a série de cada um pesaria no build.
 */
export function maisEloDoPeriodo(jogoId: JogoId, periodo: Periodo): LinhaVisivel | null {
  const melhor = calcularDestaques(rankingDoJogo(jogoId, periodo, TAMANHO_VARIACOES)).maisElo;
  return melhor ? paraVisivel(melhor, periodo) : null;
}

/** maisEloDoPeriodo nos três períodos, para a página do ranking trocar de período sem recarregar. */
export function maisEloPorPeriodo(jogoId: JogoId): Record<Periodo, LinhaVisivel | null> {
  return Object.fromEntries(PERIODOS.map((p) => [p.id, maisEloDoPeriodo(jogoId, p.id)])) as Record<Periodo, LinhaVisivel | null>;
}

/** Do 101 ao 200 nos três períodos: a parte do ranking que a página só baixa ao clicar em "Mostrar mais". */
export function rankingExtraPorPeriodo(jogoId: JogoId): Record<Periodo, LinhaVisivel[]> {
  return Object.fromEntries(PERIODOS.map((p) => [p.id, rankingVisivel(jogoId, p.id, TAMANHO_AMPLIADO).slice(TAMANHO_TOP)])) as Record<Periodo, LinhaVisivel[]>;
}

/** O ranking do jogo nos três períodos, para trocar de período sem recarregar. */
export function rankingPorPeriodo(jogoId: JogoId): Record<Periodo, LinhaVisivel[]> {
  return Object.fromEntries(PERIODOS.map((p) => [p.id, rankingVisivel(jogoId, p.id)])) as Record<Periodo, LinhaVisivel[]>;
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
  /** Início real do gráfico quando a conta tem menos de 30 dias de coletas (ISO); null = 30 dias inteiros. */
  historicoDesde: string | null;
  /** ELO ganho ou perdido nas últimas 24 h; null sem coleta de 24 h atrás para comparar. */
  variacao24h: number | null;
}

export function perfilDaConta(conta: Conta): PerfilConta {
  const lista = snapshotsDoJogo(conta.jogoId);
  // O gráfico do perfil mostra os últimos 30 dias inteiros, mesmo atravessando a virada de temporada.
  const ultimaColeta = lista[lista.length - 1];
  const corte = ultimaColeta ? new Date(new Date(ultimaColeta.coletadoEm).getTime() - (30 * 24 + 12) * 3600_000).toISOString() : "";
  const pontos: { coletadoEm: string; elo: number; posicao: number }[] = [];
  for (const s of lista) {
    const e = s.entradas.find((x) => x.contaId === conta.id);
    if (e) pontos.push({ coletadoEm: s.coletadoEm, elo: e.elo, posicao: e.posicaoBR });
  }
  const atual = lista[lista.length - 1]?.entradas.find((x) => x.contaId === conta.id) ?? null;
  const desde = corte;
  const historico = pontos.filter((p) => p.coletadoEm >= desde).map(({ coletadoEm, elo }) => ({ coletadoEm, elo }));
  const antes24h = temHistorico(conta.jogoId, "24h")
    ? snapshotInicioPeriodo(conta.jogoId, "24h")?.entradas.find((x) => x.contaId === conta.id)
    : undefined;
  return {
    conta,
    atual,
    melhorPosicao: pontos.length ? Math.min(...pontos.map((p) => p.posicao)) : null,
    picoElo: pontos.length ? Math.max(...pontos.map((p) => p.elo)) : null,
    historico,
    variacao30d: historico.length > 1 && atual ? atual.elo - historico[0].elo : null,
    historicoDesde:
      historico.length > 1 && ultimaColeta && new Date(ultimaColeta.coletadoEm).getTime() - new Date(historico[0].coletadoEm).getTime() < 29 * 24 * 3600_000
        ? historico[0].coletadoEm
        : null,
    variacao24h: antes24h && atual ? atual.elo - antes24h.elo : null,
  };
}

export function dataDaColeta(jogoId: JogoId): Date | null {
  const s = snapshotAtual(jogoId);
  return s ? new Date(s.coletadoEm) : null;
}

/** Jogos que já têm pelo menos uma coleta. */
export function jogosComDados(): JogoId[] {
  return JOGOS.filter((j) => snapshotAtual(j.id)).map((j) => j.id);
}

/** O que mudou entre as duas últimas coletas do jogo (status da coleta no estúdio). */
export interface MovimentoColeta {
  /** Horário da coleta anterior (ISO). */
  anterior: string;
  /** Contas com partidas novas (vitórias + derrotas mudaram). */
  jogaram: number;
  subiram: number;
  cairam: number;
  /** Contas que entraram no top 100 (não estavam nele na coleta anterior). A coleta pode ir mais fundo de uma vez, então quem só apareceu fora do top não conta. */
  novos: number;
}

export function movimentoDaColeta(jogoId: JogoId): MovimentoColeta | null {
  const lista = snapshotsDoJogo(jogoId);
  if (lista.length < 2) return null;
  const atual = lista[lista.length - 1];
  const ant = lista[lista.length - 2];
  const antes = new Map(ant.entradas.map((e) => [e.contaId, e]));
  const m: MovimentoColeta = { anterior: ant.coletadoEm, jogaram: 0, subiram: 0, cairam: 0, novos: 0 };
  for (const e of atual.entradas) {
    const a = antes.get(e.contaId);
    if (e.posicaoBR <= TAMANHO_TOP && (!a || a.posicaoBR > TAMANHO_TOP)) m.novos++;
    if (!a) continue;
    if (e.vitorias + e.derrotas !== a.vitorias + a.derrotas) m.jogaram++;
    if (e.elo > a.elo) m.subiram++;
    else if (e.elo < a.elo) m.cairam++;
  }
  return m;
}

/** Horários das coletas guardadas do jogo nas últimas `horas` horas antes da mais recente (ISO, da mais antiga à mais nova). */
export function coletasRecentes(jogoId: JogoId, horas = 30): string[] {
  const lista = snapshotsDoJogo(jogoId);
  const ult = lista[lista.length - 1];
  if (!ult) return [];
  const desde = new Date(ult.coletadoEm).getTime() - horas * 3600_000;
  return lista.map((s) => s.coletadoEm).filter((t) => new Date(t).getTime() >= desde);
}
