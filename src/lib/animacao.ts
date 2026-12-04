// Dados da animação do ranking (gerador de GIF do Estúdio): as posições do top 15 em algumas
// coletas do período, do início da janela até agora. O navegador desenha e grava o GIF;
// nada é pré-gerado no build.

import "./recursos-servidor";
import { nickDoCartao } from "./cartoes-desenho";
import { CONTAS, JOGADORES, fonteDoJogo, snapshotsDoJogo } from "./dados";
import { faccaoVisivel } from "./faccoes";
import { urlIconeFaccao } from "./icones-faccao";
import { JOGOS, PERIODOS, buscarJogo, infoPeriodo } from "./jogos";
import { TAMANHO_TOP, janelaDoPeriodo, snapshotAtual, snapshotInicioPeriodo, temHistorico } from "./ranking";
import { textoJanela } from "./janela";
import type { JogoId, Periodo, Snapshot } from "./tipos";

export const TOP_ANIMACAO = 15;
/** No máximo tantos quadros-chave (coletas) por animação, para ela durar uns 10 segundos. */
const MAX_QUADROS = 8;

export interface JogadorAnimacao {
  id: string;
  nick: string;
  /** URL original da foto (chave do <jogo>-fotos.json, onde ela vem embutida); null = sem foto. */
  fotoUrl: string | null;
  /** Ícone da raça (WC3 e SC2, os jogos que mostram facção); null nos outros ou sem ícone. */
  racaIcone: string | null;
  /** SC2: sem foto, a raça entra no lugar do "?" (como nos cartões); senão vai ao lado do nick. */
  racaNoAvatar: boolean;
  /** Animação por raça: o jogador entra pela raça secundária (com o MMR dela), como no filtro do site. */
  segundaRaca?: boolean;
  /** Animação internacional: país do jogador (minúsculas) e a bandeira em data URI (null = sem desenho, vai a sigla). */
  pais?: string | null;
  bandeira?: string | null;
}

export interface QuadroAnimacao {
  em: string;
  /** Posição BR e rating de cada jogador da animação nessa coleta; ausente = fora do ranking coletado. */
  pos: Record<string, [number, number]>;
  /**
   * Saldo do rating de cada jogador no vídeo até esta coleta: o rating agora menos o da coleta imediatamente
   * anterior ao primeiro quadro (a coleta anterior de verdade). Ex.: +10 numa coleta e −15 na seguinte = −5,
   * e o −5 fica até o fim. Quem não tem a coleta anterior ao primeiro quadro conta a partir da primeira coleta
   * (de verdade) em que aparece. Ausente = jogador fora do ranking nesta coleta.
   */
  delta: Record<string, number>;
}

export interface DadosAnimacao {
  jogoId: JogoId;
  periodo: Periodo;
  sigla: string;
  nome: string;
  cor: string;
  rating: string;
  fonte: string;
  rotuloPeriodo: string;
  /** null quando dá para animar; senão, o motivo (mostrado no estúdio). */
  indisponivel: string | null;
  /** WC3: animação do top 15 de uma raça (posição na raça pelo MMR dela); null = ranking geral. */
  raca: string | null;
  /** Ícone da raça da animação (para o título); null no ranking geral. */
  racaIconeTitulo: string | null;
  /**
   * Animação por raça: false quando a coleta do início do período ainda não trazia o MMR das raças
   * secundárias, então a posição na raça naquele momento não é comprovável e a variação sai como "–".
   * As coletas animadas são só as que trazem esse MMR.
   */
  variacaoComprovada: boolean;
  /** Jogadores sem posição conhecida no início (a primeira coleta não ia tão fundo): RANK mostra traço, não NEW. */
  semPosicaoInicial?: string[];
  /** Animação por raça: o histórico de raças começa depois do início do período (data da primeira coleta usada). */
  avisoRaca: string | null;
  jogadores: JogadorAnimacao[];
  quadros: QuadroAnimacao[];
  /** "en" na animação do top 15 internacional (textos em inglês e bandeiras); ausente = top 15 BR em português. */
  idioma?: "en";
  /** WC3 (internacional e BR): o número e a ordem são o nível da W3Champions (pontos de ranking), desenhado como a barra de nível deles. */
  nivel?: boolean;
}

/**
 * Saldo acumulado da VAR. em cada quadro (ver `QuadroAnimacao.delta`). `anteriores[i]` é o rating de cada
 * jogador na coleta imediatamente anterior ao quadro i (null = não há coleta anterior).
 */
export function saldosAcumulados(
  pos: Record<string, [number, number]>[],
  anteriores: (Map<string, [number, number]> | null)[],
  arredondar: (v: number) => number = (v) => v,
): Record<string, number>[] {
  const base = new Map<string, number>();
  return pos.map((p, i) => {
    const saldo: Record<string, number> = {};
    for (const id of Object.keys(p)) {
      if (!base.has(id)) base.set(id, anteriores[i]?.get(id)?.[1] ?? p[id][1]);
      saldo[id] = arredondar(p[id][1] - base.get(id)!);
    }
    return saldo;
  });
}

const contaPorId = new Map(CONTAS.map((c) => [c.id, c]));
const fotoPorJogador = new Map(JOGADORES.map((j) => [j.id, j.fotoUrl ?? null]));

function jogadorAnimacao(jogoId: JogoId, id: string, racaFiltro: string | null = null, racaIcone: string | null = null): JogadorAnimacao {
  const c = contaPorId.get(id);
  const principal = c ? faccaoVisivel(jogoId, c.faccaoPrincipal) : "";
  // `racaIcone`: ranking geral por nível, em que o ícone é o da raça de maior nível da conta (sem pílula OFFRACE).
  const raca = racaFiltro ?? racaIcone ?? principal;
  return {
    id,
    // O mesmo nick dos PNGs (letras que as fontes não desenham saem), para o jogador não ter dois nomes.
    nick: nickDoCartao(c?.nickNoJogo ?? id),
    fotoUrl: c ? (fotoPorJogador.get(c.jogadorId) ?? null) : null,
    racaIcone: raca ? urlIconeFaccao(jogoId, raca) : null,
    racaNoAvatar: jogoId === "sc2",
    ...(racaFiltro && principal !== racaFiltro ? { segundaRaca: true } : {}),
  };
}

/** A coleta já traz o MMR das raças secundárias (a coleta passou a gravá-lo em 29/11/2026)? */
function temRacasSecundarias(s: Snapshot): boolean {
  return s.entradas.some((e) => e.outrasRacas?.length);
}

/**
 * Ranking de uma raça numa coleta, com a mesma regra do filtro do site: quem tem a raça como
 * principal (com o MMR geral) e quem também joga com ela (com o MMR dessa raça), em ordem de MMR
 * e, no empate, pela posição no ranking geral. Devolve posição na raça e MMR por conta.
 */
export function rankingDaRaca(s: Snapshot, jogoId: JogoId, raca: string): Map<string, [number, number]> {
  const lista: { id: string; elo: number; geral: number }[] = [];
  for (const e of s.entradas.slice(0, TAMANHO_TOP)) {
    const c = contaPorId.get(e.contaId);
    const principal = c ? faccaoVisivel(jogoId, c.faccaoPrincipal) : "";
    if (!principal) continue;
    if (principal === raca) lista.push({ id: e.contaId, elo: e.elo, geral: e.posicaoBR });
    else {
      const outra = e.outrasRacas?.find((o) => o.faccao === raca);
      if (outra) lista.push({ id: e.contaId, elo: outra.elo, geral: e.posicaoBR });
    }
  }
  lista.sort((a, b) => b.elo - a.elo || a.geral - b.geral);
  return new Map(lista.map((l, i) => [l.id, [i + 1, l.elo]]));
}

/** WC3: a animação BR sai pelo MMR (padrão, a ordem do site) ou pelo nível da W3Champions (como a internacional). */
export type MedidaBr = "mmr" | "nivel";

/** A coleta já traz o nível da W3Champions (gravado desde 30/11/2026)? */
function temNivel(s: Snapshot): boolean {
  return s.entradas.some((e) => e.nivel !== undefined);
}

/** A coleta já traz o nível das raças secundárias (gravado desde 04/12/2026)? */
function temNivelPorRaca(s: Snapshot): boolean {
  return s.entradas.some((e) => e.outrasRacas?.some((o) => o.nivel !== undefined));
}

/**
 * Ranking BR pelo nível da W3Champions numa coleta, com a mesma regra do top internacional por nível:
 * uma linha por conta, com a raça de maior nível, em ordem de nível e, no empate, de MMR. Com `raca`,
 * vale o nível dessa raça (como principal ou secundária), como no filtro de raça. Entram todas as contas
 * BR coletadas, não só o top 100 do MMR: quem joga muito pode ter nível alto com MMR mais baixo.
 * Devolve posição e nível por conta, e a raça do nível usado.
 */
export function rankingPorNivel(s: Snapshot, jogoId: JogoId, raca: string | null): { pos: Map<string, [number, number]>; raca: Map<string, string> } {
  const lista: { id: string; nivel: number; elo: number; raca: string }[] = [];
  for (const e of s.entradas) {
    const c = contaPorId.get(e.contaId);
    const principal = c ? faccaoVisivel(jogoId, c.faccaoPrincipal) : "";
    const opcoes = [
      ...(e.nivel !== undefined ? [{ faccao: principal, nivel: e.nivel, elo: e.elo }] : []),
      ...(e.outrasRacas ?? []).filter((o) => o.nivel !== undefined).map((o) => ({ faccao: o.faccao, nivel: o.nivel!, elo: o.elo })),
    ].filter((o) => (raca ? o.faccao === raca : true));
    if (!opcoes.length) continue;
    const melhor = opcoes.reduce((a, b) => (b.nivel > a.nivel || (b.nivel === a.nivel && b.elo > a.elo) ? b : a));
    lista.push({ id: e.contaId, nivel: melhor.nivel, elo: melhor.elo, raca: melhor.faccao });
  }
  lista.sort((a, b) => b.nivel - a.nivel || b.elo - a.elo);
  return { pos: new Map(lista.map((l, i) => [l.id, [i + 1, l.nivel]])), raca: new Map(lista.map((l) => [l.id, l.raca])) };
}

/** Raças com animação própria: as do jogo que aparecem no ranking atual (como principal ou secundária). */
export function racasDaAnimacao(jogoId: JogoId): string[] {
  const jogo = buscarJogo(jogoId);
  const atual = snapshotAtual(jogoId);
  if (!jogo?.mostraFaccao || !JOGOS_COM_RACA.has(jogoId) || !atual) return [];
  const presentes = new Set<string>();
  for (const e of atual.entradas.slice(0, TAMANHO_TOP)) {
    const c = contaPorId.get(e.contaId);
    const principal = c ? faccaoVisivel(jogoId, c.faccaoPrincipal) : "";
    if (!principal) continue;
    presentes.add(principal);
    for (const o of e.outrasRacas ?? []) presentes.add(o.faccao);
  }
  return jogo.faccoes.filter((f) => presentes.has(f));
}

/** Animação por raça nos mesmos jogos em que o site tem o filtro de raça. */
const JOGOS_COM_RACA = new Set<JogoId>(["wc3", "sc2"]);

export function chaveAnimacaoBr(jogoId: JogoId, periodo: Periodo, raca: string | null = null, medida: MedidaBr = "mmr") {
  return `${jogoId}|${periodo}${raca ? `|${raca}` : ""}${medida === "nivel" ? "|nivel" : ""}`;
}

export function dadosAnimacao(jogoId: JogoId, periodo: Periodo, raca: string | null = null, medida: MedidaBr = "mmr"): DadosAnimacao {
  const jogo = buscarJogo(jogoId)!;
  const info = infoPeriodo(periodo);
  const nivel = jogoId === "wc3" && medida === "nivel";
  const base: DadosAnimacao = {
    jogoId,
    periodo,
    sigla: jogo.sigla,
    nome: jogo.nome,
    cor: jogo.cor,
    rating: nivel ? "Nível" : jogo.rating,
    fonte: fonteDoJogo(jogoId) ?? jogo.fonte,
    rotuloPeriodo: info.curto,
    indisponivel: null,
    raca,
    racaIconeTitulo: raca ? urlIconeFaccao(jogoId, raca) : null,
    variacaoComprovada: true,
    avisoRaca: null,
    jogadores: [],
    quadros: [],
    ...(nivel ? { nivel: true } : {}),
  };
  const atual = snapshotAtual(jogoId);
  if (!atual) return { ...base, indisponivel: `Ainda não há dados de ${jogo.nome}.` };
  if (!temHistorico(jogoId, periodo)) {
    const primeira = snapshotsDoJogo(jogoId)[0];
    return {
      ...base,
      indisponivel: `O histórico de ${jogo.nome} ainda não cobre ${info.texto} (a primeira coleta foi em ${new Date(primeira.coletadoEm).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}). A animação fica disponível quando houver coletas suficientes.`,
    };
  }
  const lista = snapshotsDoJogo(jogoId);
  const inicio = snapshotInicioPeriodo(jogoId, periodo)!;
  let janela = lista.slice(lista.indexOf(inicio));
  let variacaoComprovada = true;
  // Semana ou mês com histórico ainda curto: a animação começa na coleta mais antiga (a capa mostra as datas).
  const janelaReal = janelaDoPeriodo(jogoId, periodo);
  let avisoRaca: string | null = janelaReal?.parcial
    ? `O histórico de ${jogo.nome} ainda não cobre ${info.texto}: a animação cobre ${textoJanela(periodo, janelaReal, "")}. A capa mostra as datas de verdade.`
    : null;
  if (raca || nivel) {
    // Só as coletas com o dado da animação dão a posição: o MMR das raças secundárias (por raça), o nível
    // (por nível) ou o nível das raças secundárias (por raça e nível). As mais antigas ficam de fora.
    const valida = nivel ? (raca ? temNivelPorRaca : temNivel) : temRacasSecundarias;
    const oQue = nivel ? (raca ? "O nível da W3Champions por raça" : "O nível da W3Champions") : "O MMR por raça";
    const validas = janela.filter(valida);
    if (!validas.length) {
      return {
        ...base,
        indisponivel:
          nivel && raca
            ? `O nível da W3Champions das raças secundárias passou a ser coletado em 04/12/2026: a animação por raça e nível aparece depois da próxima coleta do ${jogo.sigla}.`
            : nivel
              ? `As coletas de ${jogo.nome} ${info.texto} ainda não trazem o nível da W3Champions.`
              : `As coletas de ${jogo.nome} ${info.texto} ainda não trazem o MMR por raça.`,
      };
    }
    const desde = new Date(validas[0].coletadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", " às");
    const animacao = nivel ? (raca ? "a animação por raça e nível" : "a animação por nível") : "a animação por raça";
    const naPosicao = nivel ? (raca ? "na raça pelo nível" : "pelo nível") : "na raça";
    if (validas[0] !== janela[0] && janelaReal?.parcial) {
      // Semana ou mês ainda incompletos: o período já começa "na coleta mais antiga disponível", então a
      // animação começa na primeira coleta com o dado e a variação de posição compara com ela
      // (a capa e o subtítulo mostram essa data).
      avisoRaca = `${oQue} só passou a ser coletado em ${desde}: ${animacao} começa nessa coleta e a variação de posição compara com ela (a capa mostra as datas de verdade).`;
    } else if (validas[0] !== janela[0]) {
      variacaoComprovada = false;
      avisoRaca = `${oQue} só passou a ser coletado em ${desde}, depois do início do período. A animação começa nessa coleta e a variação aparece como "–", porque a posição ${naPosicao} no início do período não é comprovável.`;
    }
    janela = validas;
  }
  const n = Math.min(MAX_QUADROS, janela.length);
  const escolhidos = Array.from({ length: n }, (_, i) => janela[Math.round((i * (janela.length - 1)) / Math.max(1, n - 1))]).filter(
    (s, i, arr) => arr.indexOf(s) === i,
  );
  // Posição e rating de cada conta em cada coleta: do ranking geral ou do ranking da raça.
  const ratingsDe = (s: Snapshot) =>
    nivel
      ? rankingPorNivel(s, jogoId, raca).pos
      : raca
        ? rankingDaRaca(s, jogoId, raca)
        : new Map(s.entradas.map((e) => [e.contaId, [e.posicaoBR, e.elo] as [number, number]]));
  // Posição e número de cada conta em cada coleta: do ranking geral, da raça ou do nível.
  const posicoes = escolhidos.map(ratingsDe);
  const ids = new Set<string>();
  for (const m of posicoes) for (const [id, [pos]] of m) if (pos <= TOP_ANIMACAO) ids.add(id);
  const pos = escolhidos.map((_, i) => {
    const p: Record<string, [number, number]> = {};
    for (const [id, v] of posicoes[i]) if (ids.has(id)) p[id] = v;
    return p;
  });
  // VAR.: saldo desde a coleta anterior ao primeiro quadro (na lista completa de coletas do jogo), que
  // fica na tela até o fim do vídeo.
  const saldos = saldosAcumulados(
    pos,
    escolhidos.map((s) => {
      const iAnterior = lista.indexOf(s) - 1;
      return iAnterior >= 0 ? ratingsDe(lista[iAnterior]) : null;
    }),
    nivel ? (v) => Math.round(v * 100) / 100 : undefined,
  );
  // Por nível, no ranking geral: o ícone é o da raça de maior nível na coleta mais recente em que a conta aparece.
  const racaDoNivel = new Map<string, string>();
  if (nivel && !raca) for (const s of escolhidos) for (const [id, r] of rankingPorNivel(s, jogoId, null).raca) if (ids.has(id) && r) racaDoNivel.set(id, r);
  const quadros = escolhidos.map((s, i): QuadroAnimacao => ({ em: s.coletadoEm, pos: pos[i], delta: saldos[i] }));
  return {
    ...base,
    variacaoComprovada,
    avisoRaca,
    jogadores: [...ids].map((id) => jogadorAnimacao(jogoId, id, raca, racaDoNivel.get(id) ?? null)),
    quadros,
  };
}

/** Todas as combinações de jogo e período, para o estúdio trocar sem recarregar. */
export function todasAnimacoes(): Record<string, DadosAnimacao> {
  const saida: Record<string, DadosAnimacao> = {};
  for (const j of JOGOS) {
    const racas = racasDaAnimacao(j.id);
    for (const p of PERIODOS) {
      saida[chaveAnimacaoBr(j.id, p.id)] = dadosAnimacao(j.id, p.id);
      for (const r of racas) saida[chaveAnimacaoBr(j.id, p.id, r)] = dadosAnimacao(j.id, p.id, r);
      // WC3: as mesmas animações pelo nível da W3Champions (geral e por raça).
      if (j.id === "wc3") {
        saida[chaveAnimacaoBr(j.id, p.id, null, "nivel")] = dadosAnimacao(j.id, p.id, null, "nivel");
        for (const r of racas) saida[chaveAnimacaoBr(j.id, p.id, r, "nivel")] = dadosAnimacao(j.id, p.id, r, "nivel");
      }
    }
  }
  return saida;
}
