// Cartões "Quem subiu" e "Quem caiu": as maiores altas e quedas de rating (MMR ou ELO) do período,
// por jogo ou somando todos os jogos do site ("todos"). Desenhados pelo ImageResponse (Satori): só
// flexbox e estilos inline.
//
// Regra do cartão geral: cada jogo tem a sua escala de rating (o MMR do SC2 vai de 2.000 a 7.000, o
// ELO dos Age fica entre 1.000 e 2.500), então somar ou comparar pontos crus favoreceria o jogo de
// escala maior. A ordem é pela variação percentual do rating de cada jogador no próprio jogo
// (pontos ganhos ÷ rating no início do período). O cartão mostra os pontos, o percentual e o ícone do
// jogo de cada um. Só entram jogos com histórico no período; os outros aparecem no aviso do cartão.

import type { ReactNode } from "react";
import {
  AMARELO,
  AvatarCartao,
  CAI,
  CLARO,
  Cabeca,
  EspacoMarcar,
  IconeFaccaoCartao,
  Moldura,
  SOBE,
  STORIES_BASE,
  STORIES_TOPO,
  SeloIcone,
  Triangulo,
  TituloDuplo,
  VIDRO_PX,
  caber,
  chaveFundo,
  estiloVidro,
  paraCartao,
  prepararCamada,
  racaAoLadoDoNick,
  rgba,
  rodapeTexto,
  svgFundoJogo,
} from "./cartoes";
import { FORMATOS, JOGO_TODOS, type FormatoCartao } from "./cartoes-config";
import { fonteDoJogo } from "./dados";
import { faccaoVisivel } from "./faccoes";
import { comSinal, diaMes, diaMesHora } from "./formato";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { JOGOS, buscarJogo, infoPeriodo } from "./jogos";
import { TAMANHO_VARIACOES, dataDaColeta, janelaDoPeriodo, rankingDoJogo, snapshotInicioPeriodo } from "./ranking";
import { janelaGeral, rotuloJanela, textoJanela } from "./janela";
import type { Jogo, JogoId, LinhaRanking, Periodo } from "./tipos";

/** "todos" = cartão geral, com todos os jogos do site. */
export const TODOS = JOGO_TODOS;
export type JogoOuTodos = JogoId | typeof TODOS;
export type ModeloVariacao = "subiu" | "caiu";

export function ehJogoOuTodos(j: string): j is JogoOuTodos {
  return j === TODOS || JOGOS.some((x) => x.id === j);
}

/** Identidade visual do cartão geral: o verde da marca, sem ícone de jogo no fundo. */
export const GERAL: Jogo = {
  id: TODOS as JogoId,
  sigla: "Todos",
  nome: "Todos os jogos",
  cor: "#1fa35a",
  corTexto: "#ffffff",
  modo: "",
  fonte: "",
  rating: "ELO",
  rotuloFaccao: "",
  faccoes: [],
  mapas: [],
};

export interface ItemVariacao {
  l: LinhaRanking;
  jogo: Jogo;
  /** Pontos de rating ganhos (positivo) ou perdidos (negativo) no período. */
  pontos: number;
  /** Variação percentual sobre o rating do início do período. */
  pct: number;
  /**
   * WC3: linha de uma raça que não é a principal da conta (o mesmo jogador pode aparecer uma vez por
   * raça). Nessa linha `l.conta.faccaoPrincipal`, `l.atual.elo` e `pontos` são do MMR dessa raça.
   */
  outraRaca?: string;
}

export interface ResultadoVariacao {
  itens: ItemVariacao[];
  /** Jogos que entraram na comparação (têm histórico no período). */
  comHistorico: Jogo[];
  /** Jogos com coleta, mas ainda sem histórico para comparar no período. */
  semHistorico: Jogo[];
}

/** Quantos nomes o cartão e a legenda mostram no máximo. */
const MAXIMO = 10;

function itensDoJogo(jogoId: JogoId, periodo: Periodo, sobe: boolean): { itens: ItemVariacao[]; historico: boolean | null } {
  const jogo = buscarJogo(jogoId)!;
  // Ganhos e perdas olham todos os BRs da coleta (TAMANHO_VARIACOES), não só o top 100 exibido.
  const linhas = rankingDoJogo(jogoId, periodo, TAMANHO_VARIACOES);
  if (!linhas.length) return { itens: [], historico: null };
  if (linhas[0].semHistorico) return { itens: [], historico: false };
  const itens = linhas
    // Quem entrou no top durante o período não tem rating de partida comparável.
    .filter((l) => !l.novo && !l.semHistorico && (sobe ? l.variacaoElo > 0 : l.variacaoElo < 0))
    .map((l) => {
      const inicio = l.atual.elo - l.variacaoElo;
      return { l: paraCartao(l), jogo, pontos: l.variacaoElo, pct: inicio > 0 ? (l.variacaoElo / inicio) * 100 : 0 };
    });
  if (jogoId === "wc3") itens.push(...itensDeOutrasRacas(jogoId, periodo, linhas, sobe));
  return { itens, historico: true };
}

/**
 * WC3 (pedido do Max): cada raça tem o próprio MMR, então quem jogou com outra raça no período entra
 * também com uma linha dessa raça, com a variação do MMR dela (nunca somada à da raça principal).
 * Só entra a raça que a conta já tinha na coleta do início do período; uma raça nova não tem com o
 * que comparar.
 */
function itensDeOutrasRacas(jogoId: JogoId, periodo: Periodo, linhas: LinhaRanking[], sobe: boolean): ItemVariacao[] {
  const jogo = buscarJogo(jogoId)!;
  const inicio = new Map((snapshotInicioPeriodo(jogoId, periodo)?.entradas ?? []).map((e) => [e.contaId, e]));
  const itens: ItemVariacao[] = [];
  for (const l of linhas) {
    if (l.novo || l.semHistorico) continue;
    for (const r of l.atual.outrasRacas ?? []) {
      const velha = inicio.get(l.conta.id)?.outrasRacas?.find((o) => o.faccao === r.faccao);
      if (!velha) continue;
      const pontos = r.elo - velha.elo;
      if (sobe ? pontos <= 0 : pontos >= 0) continue;
      const linha: LinhaRanking = {
        ...l,
        conta: { ...l.conta, faccaoPrincipal: r.faccao },
        atual: { ...l.atual, elo: r.elo, vitorias: r.vitorias, derrotas: r.derrotas },
        variacaoElo: pontos,
      };
      itens.push({ l: paraCartao(linha), jogo, pontos, pct: velha.elo > 0 ? (pontos / velha.elo) * 100 : 0, outraRaca: r.faccao });
    }
  }
  return itens;
}

/** Nota das legendas quando entra uma linha de raça que não é a principal. */
export const NOTA_RACAS = "(No Warcraft 3 cada raça tem o próprio MMR: quem jogou com mais de uma raça aparece uma vez por raça, com a variação de cada uma.)";

/** Texto da raça para a legenda: "Elfinho (Orc)" quando a linha é de uma raça que não é a principal. */
export const nickComRaca = (x: ItemVariacao) => (x.outraRaca ? `${x.l.conta.nickNoJogo} (${x.outraRaca})` : x.l.conta.nickNoJogo);

/** Maiores altas (ou quedas) de rating: de um jogo, por pontos; de todos os jogos, por percentual. */
export function variacoes(alvo: JogoOuTodos, periodo: Periodo, sobe: boolean, criterio: "auto" | "pontos" = "auto"): ResultadoVariacao {
  const ids = alvo === TODOS ? JOGOS.map((j) => j.id) : [alvo];
  const comHistorico: Jogo[] = [];
  const semHistorico: Jogo[] = [];
  const todos: ItemVariacao[] = [];
  for (const id of ids) {
    const r = itensDoJogo(id, periodo, sobe);
    if (r.historico === true) comHistorico.push(buscarJogo(id)!);
    if (r.historico === false) semHistorico.push(buscarJogo(id)!);
    todos.push(...r.itens);
  }
  const chave = (x: ItemVariacao) => (alvo === TODOS && criterio === "auto" ? Math.abs(x.pct) : Math.abs(x.pontos));
  const itens = todos
    .sort((a, b) => chave(b) - chave(a) || Math.abs(b.pontos) - Math.abs(a.pontos) || a.l.atual.posicaoBR - b.l.atual.posicaoBR)
    .slice(0, MAXIMO);
  return { itens, comHistorico, semHistorico };
}

const fmtPct = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** "+5,1%" ou "−3,0%". */
export function pctComSinal(p: number) {
  return `${p >= 0 ? "+" : "−"}${fmtPct.format(Math.abs(p))}%`;
}

export const siglas = (js: Jogo[]) => js.map((j) => j.sigla).join(", ");

/**
 * Período real de um cartão (um jogo ou vários): o texto à direita do cabeçalho ("7 DIAS" ou
 * "DESDE 28/11 · 4 DIAS"), o texto para legendas ("nos últimos 7 dias" ou "desde 28/11 (...)") e,
 * nos gerais com inícios em dias diferentes, a nota com o início de cada jogo.
 */
export function periodoReal(jogos: Jogo[], periodo: Periodo): { direita: string; texto: string; curto: string; nota: string | null } {
  const info = infoPeriodo(periodo);
  if (jogos.length === 1) {
    const j = janelaDoPeriodo(jogos[0].id, periodo);
    return {
      direita: (rotuloJanela(j) ?? info.rotulo).toUpperCase(),
      texto: textoJanela(periodo, j, info.texto),
      curto: j?.parcial ? `desde ${diaMes(new Date(j.desde))}` : info.texto,
      nota: null,
    };
  }
  const janelas = jogos.map((jg) => ({ jg, j: janelaDoPeriodo(jg.id, periodo) }));
  const g = janelaGeral(janelas.map((x) => x.j));
  if (!g) return { direita: info.rotulo.toUpperCase(), texto: info.texto, curto: info.texto, nota: null };
  const desde = diaMes(new Date(g.desde));
  let nota: string | null = null;
  if (g.mista) {
    const grupos = new Map<string, Jogo[]>();
    for (const { jg, j } of janelas) {
      const k = j?.parcial ? `desde ${diaMes(new Date(j.desde))}` : info.rotulo;
      grupos.set(k, [...(grupos.get(k) ?? []), jg]);
    }
    nota = `Histórico: ${[...grupos].map(([k, js]) => `${siglas(js)} ${k}`).join(" · ")}`;
  }
  const resto = periodo === "30d" ? "o mês vai se completando" : "a semana vai se completando";
  return { direita: `DESDE ${desde}`, texto: `desde ${desde} (histórico ainda curto; ${resto})`, curto: `desde ${desde}`, nota };
}

/* ------------------------------------------------------------------ */
/* Disposição por formato                                              */
/* ------------------------------------------------------------------ */

interface DisposicaoVariacao {
  /** Escala da moldura (cabeçalho e rodapé). */
  s: number;
  padding: string;
  px: number;
  titulo: number;
  /** Escala do destaque (o 1º) e da lista. */
  heroi: number;
  lista: number;
  /** Quantos nomes cabem (o destaque e a lista). */
  n: number;
  colunas: number;
  /** Destaque à esquerda e lista à direita. */
  lado: boolean;
  /** Pílula para o @ do jogador (stories). */
  marcar: boolean;
  /** Tamanho fixo do nick nas listas, em px (36 no stories). */
  nick: number;
}

const DISPOSICAO: Record<FormatoCartao, DisposicaoVariacao> = {
  stories: { s: 1.25, padding: `${STORIES_TOPO}px 80px ${STORIES_BASE}px`, px: 80, titulo: 96, heroi: 0.9, lista: 1.12, n: 8, colunas: 1, lado: false, marcar: true, nick: 36 },
  feed: { s: 1, padding: "56px 72px 44px", px: 72, titulo: 66, heroi: 0.8, lista: 0.84, n: 9, colunas: 2, lado: false, marcar: false, nick: 24 },
  horizontal: { s: 1.1, padding: "72px 96px 56px", px: 96, titulo: 104, heroi: 1.12, lista: 1.0, n: 10, colunas: 1, lado: true, marcar: false, nick: 32 },
};

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

export function IconeJogo({ jogo, tamanho }: { jogo: Jogo; tamanho: number }) {
  return <SeloIcone jogo={jogo} icone={iconeJogoCartao(jogo.id)} tamanho={tamanho} />;
}

/** Cabeçalho do cartão geral: os ícones dos jogos que entraram e "TODOS OS JOGOS". */
export function CabecaGeral({ jogos, s, direita }: { jogos: Jogo[]; s: number; direita: string }) {
  // Todos os jogos do site; os que ainda não entraram na comparação ficam apagados.
  const dentro = new Set(jogos.map((j) => j.id));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 * s }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6 * s, margin: `${-10 * s}px 0` }}>
        {JOGOS.map((j) => (
          <div key={j.id} style={{ display: "flex", opacity: dentro.has(j.id) ? 1 : 0.28 }}>
            <IconeJogo jogo={j} tamanho={54 * s} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flex: 1, fontFamily: "Barlow, CJK", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 }}>TODOS OS JOGOS</div>
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 30 * s, color: CLARO }}>{direita}</div>
    </div>
  );
}

/** "+112" com triângulo, na cor da alta ou da queda. */
function Valor({ pontos, tamanho, unidade }: { pontos: number; tamanho: number; unidade?: string }) {
  const cor = pontos > 0 ? SOBE : CAI;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: tamanho * 0.14, color: cor }}>
      <Triangulo tamanho={tamanho * 0.56} cor={cor} paraBaixo={pontos < 0} />
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho, lineHeight: 1 }}>{comSinal(pontos)}</div>
      {unidade ? <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho * 0.42, lineHeight: 1, color: "#fff", marginLeft: tamanho * 0.04 }}>{unidade}</div> : null}
    </div>
  );
}

function textoPosicao(l: LinhaRanking) {
  const d = l.variacaoPosicao;
  if (d > 0) return `subiu ${d} ${d === 1 ? "posição" : "posições"}`;
  if (d < 0) return `caiu ${-d} ${d === -1 ? "posição" : "posições"}`;
  return "mesma posição";
}

/**
 * Pedido do Max: o rating do 1º no início do período e agora ("ELO 1234 → 1406"), logo abaixo da
 * variação. O de antes é o atual menos a variação do período (a mesma conta do percentual).
 */
function AntesDepois({ antes, agora, rating, pontos, s }: { antes: number; agora: number; rating: string; pontos: number; s: number }) {
  const cor = pontos > 0 ? SOBE : CAI;
  const t = 50 * s;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8 * s,
        paddingLeft: 22 * s,
        borderLeft: `${Math.max(2, 3 * s)}px solid ${rgba("#ffffff", 0.18)}`,
        fontFamily: "Barlow, CJK",
        lineHeight: 1,
        whiteSpace: "nowrap",
      }}
    >
      <div style={{ display: "flex", fontSize: t * 0.5, color: CLARO, letterSpacing: 1 }}>{`${rating} ANTES → AGORA`}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 * s, fontSize: t }}>
        <div style={{ display: "flex", color: rgba("#ffffff", 0.75) }}>{antes}</div>
        <div style={{ display: "flex", fontSize: t * 0.9, color: cor }}>→</div>
        <div style={{ display: "flex", color: "#fff" }}>{agora}</div>
      </div>
    </div>
  );
}

/** O 1º da lista em destaque: avatar grande, nick, variação enorme e a situação atual. */
function Heroi({ item, geral, largura, s, marcar }: { item: ItemVariacao; geral: boolean; largura: number; s: number; marcar: boolean }) {
  const { l, jogo } = item;
  const faccao = faccaoVisivel(jogo.id, racaAoLadoDoNick(l));
  const avatar = 132 * s;
  const larguraTexto = largura - avatar - 28 * s;
  const sobraNick = larguraTexto - (faccao ? 64 * s : 0);
  const tamNick = caber(l.conta.nickNoJogo, sobraNick, 92 * s);
  const sub = item.outraRaca
    ? `${geral ? `${pctComSinal(item.pct)} · ` : ""}Jogando de ${item.outraRaca}`
    : geral
      ? `${pctComSinal(item.pct)} · #${l.atual.posicaoBR} do Brasil no ${jogo.sigla}`
      : `Agora #${l.atual.posicaoBR} do Brasil · ${textoPosicao(l)}`;
  return (
    <div style={{ display: "flex", flexDirection: "column", width: largura }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28 * s }}>
        <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} uf={l.jogador.uf} tamanho={avatar} />
        <div style={{ display: "flex", flexDirection: "column", width: larguraTexto, gap: 8 * s }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 * s }}>
            {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={Math.round(54 * s)} /> : null}
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamNick, lineHeight: 1, whiteSpace: "nowrap", overflow: "hidden" }}>
              {l.conta.nickNoJogo}
            </div>
          </div>
          {geral ? (
            <div style={{ display: "flex", alignItems: "center", gap: 10 * s, fontSize: 28 * s, color: CLARO }}>
              <IconeJogo jogo={jogo} tamanho={40 * s} />
              {jogo.nome}
            </div>
          ) : null}
          {marcar ? <EspacoMarcar altura={44 * s} traco={Math.max(2, 3 * s)} largura={260 * s} /> : null}
        </div>
      </div>
      {/* Ao lado da variação; se não couber (16:9, coluna estreita), desce para a linha de baixo. */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 36 * s, rowGap: 16 * s, marginTop: 20 * s }}>
        <Valor pontos={item.pontos} tamanho={150 * s} unidade={jogo.rating} />
        <AntesDepois antes={l.atual.elo - item.pontos} agora={l.atual.elo} rating={jogo.rating} pontos={item.pontos} s={s} />
      </div>
      <div style={{ display: "flex", fontSize: 30 * s, marginTop: 12 * s, color: CLARO }}>{sub}</div>
    </div>
  );
}

/** Largura (escala 1) da coluna "AGORA" com o ELO/MMR atual, nas listas de um jogo só. */
const COLUNA_AGORA = 80;
/** Largura (escala 1) da coluna da variação: só os pontos, ou pontos e percentual no cartão geral. */
const VALOR = 104;
const VALOR_GERAL = 152;

/** Uma linha da lista: posição na lista, avatar, raça e nick, jogo (geral), @ (stories) e a variação. */
function Linha({
  item,
  i,
  geral,
  largura,
  s,
  marcar,
  nickPx,
}: {
  item: ItemVariacao;
  i: number;
  geral: boolean;
  largura: number;
  s: number;
  marcar: boolean;
  nickPx: number;
}) {
  const { l, jogo } = item;
  const faccao = faccaoVisivel(jogo.id, racaAoLadoDoNick(l));
  const c = { gap: 12, pos: 42, avatar: 50, faccao: 38, jogo: 40, pilula: 150, valor: geral ? VALOR_GERAL : VALOR };
  // Todos os nicks no mesmo tamanho; o que não couber termina em "…".
  const tamNick = nickPx;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: c.gap * s, lineHeight: 1, height: 64 * s, ...estiloVidro(s, largura) }}>
      <div style={{ display: "flex", width: c.pos * s, fontFamily: "Barlow, CJK", fontSize: 40 * s, color: AMARELO }}>{i}</div>
      <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={c.avatar * s} />
      <div style={{ display: "flex", alignItems: "center", gap: 8 * s, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: "hidden" }}>
        {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={c.faccao * s} /> : null}
        <div style={{ display: "block", fontWeight: 500, fontSize: tamNick, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.conta.nickNoJogo}</div>
      </div>
      {geral ? <IconeJogo jogo={jogo} tamanho={c.jogo * s} /> : null}
      {marcar ? <EspacoMarcar altura={36 * s} traco={Math.max(2, 3 * s)} largura={c.pilula * s} estilo={{ flexShrink: 0 }} /> : null}
      {/* ELO/MMR atual: coluna própria, em letra grande (o rótulo "AGORA" e a unidade ficam uma vez só no topo da lista). */}
      {geral ? null : (
        <div style={{ display: "flex", width: COLUNA_AGORA * s, justifyContent: "flex-end", fontFamily: "Barlow, CJK", fontSize: 32 * s, color: "#ffffff" }}>{l.atual.elo}</div>
      )}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "center", width: c.valor * s, gap: 2 * s }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 * s, color: item.pontos > 0 ? SOBE : CAI }}>
          <Triangulo tamanho={22 * s} cor={item.pontos > 0 ? SOBE : CAI} paraBaixo={item.pontos < 0} />
          <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 38 * s }}>{comSinal(item.pontos)}</div>
        </div>
        {geral ? <div style={{ display: "flex", fontSize: 20 * s, color: CLARO, whiteSpace: "nowrap" }}>{`${jogo.rating} · ${pctComSinal(item.pct)}`}</div> : null}
      </div>
    </div>
  );
}

function Lista({
  itens,
  inicio,
  geral,
  largura,
  s,
  colunas,
  marcar,
  unidade,
  nickPx,
}: {
  itens: ItemVariacao[];
  inicio: number;
  geral: boolean;
  largura: number;
  s: number;
  colunas: number;
  marcar: boolean;
  unidade: string;
  nickPx: number;
}) {
  const porColuna = Math.ceil(itens.length / colunas);
  const vao = 28 * s;
  const larguraColuna = Math.floor((largura - vao * (colunas - 1)) / colunas);
  return (
    <div style={{ display: "flex", gap: vao, width: largura, alignItems: "flex-start" }}>
      {Array.from({ length: colunas }, (_, c) => (
        <div key={c} style={{ display: "flex", flexDirection: "column", gap: 8 * s, width: larguraColuna }}>
          {geral ? null : (
            <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12 * s, paddingRight: VIDRO_PX * s, fontFamily: "Barlow, CJK", fontSize: 21 * s, letterSpacing: 1.5, color: CLARO }}>
              <div style={{ display: "flex", width: COLUNA_AGORA * s, justifyContent: "flex-end" }}>AGORA</div>
              <div style={{ display: "flex", width: VALOR * s, justifyContent: "flex-end" }}>{unidade}</div>
            </div>
          )}
          {itens.slice(c * porColuna, (c + 1) * porColuna).map((it, k) => (
            <Linha key={it.l.conta.id + (it.outraRaca ?? "")} item={it} i={inicio + c * porColuna + k} geral={geral} largura={larguraColuna} s={s} marcar={marcar} nickPx={nickPx} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Vazio({ titulo, detalhe, s }: { titulo: string; detalhe: string; s: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 18 * s }}>
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 64 * s, lineHeight: 1.05 }}>{titulo}</div>
      {detalhe ? <div style={{ display: "flex", fontSize: 30 * s, color: CLARO, lineHeight: 1.35 }}>{detalhe}</div> : null}
    </div>
  );
}

/** Título "Maiores altas" e, embaixo em amarelo, o período: sempre em duas linhas, nos três formatos. */
function Titulo({ texto, resto, tamanho, jogo, s }: { texto: string; resto: string; tamanho: number; jogo: Jogo; s: number }) {
  return <TituloDuplo texto={texto} resto={resto} tamanho={tamanho} jogo={jogo} margem={`${18 * s}px 0 ${10 * s}px`} />;
}

/** Rodapé dos cartões gerais; `curto` troca a lista por "4 fontes" quando são muitas (o rodapé é uma linha só). */
export function rodapeGeral(jogos: Jogo[], curto = false) {
  const fontes = [...new Set(jogos.map((j) => fonteDoJogo(j.id) ?? j.fonte))];
  const datas = jogos.map((j) => dataDaColeta(j.id)).filter((d): d is Date => !!d);
  const data = datas.length ? new Date(Math.max(...datas.map((d) => d.getTime()))) : null;
  const quem = curto && fontes.length > 2 ? `${fontes.length} fontes` : fontes.join(", ");
  return fontes.length ? `Dados: ${quem}${data ? ` · ${diaMesHora(data)}` : ""}` : "";
}

/* ------------------------------------------------------------------ */
/* Cartão                                                              */
/* ------------------------------------------------------------------ */

/** Desenha uma vez as camadas de fundo do cartão geral (os cartões de jogo usam prepararCamadas). */
export async function prepararCamadasGerais() {
  await Promise.all(FORMATOS.map((f) => prepararCamada(chaveFundo(GERAL, f.largura, f.altura), f.largura, f.altura, () => svgFundoJogo(GERAL, f.largura, f.altura))));
}

export function elementoVariacao({
  alvo,
  periodo,
  modelo,
  formato,
}: {
  alvo: JogoOuTodos;
  periodo: Periodo;
  modelo: ModeloVariacao;
  formato: FormatoCartao;
}) {
  const geral = alvo === TODOS;
  const jogo = geral ? GERAL : buscarJogo(alvo)!;
  const sobe = modelo === "subiu";
  const info = infoPeriodo(periodo);
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s } = D;
  const util = dim.largura - 2 * D.px;
  const r = variacoes(alvo, periodo, sobe);
  const itens = r.itens.slice(0, D.n);

  const real = periodoReal(geral ? r.comHistorico : [jogo], periodo);
  const cabeca = geral ? (
    <CabecaGeral jogos={r.comHistorico} s={s} direita={real.direita} />
  ) : (
    <Cabeca jogo={jogo} s={s} direita={real.direita} />
  );
  const rodape = geral ? rodapeGeral(r.comHistorico.length ? r.comHistorico : r.semHistorico, true) : rodapeTexto(jogo);
  const larguraHeroi = D.lado ? Math.floor(util * 0.44) : util;
  const larguraLista = D.lado ? util - larguraHeroi - 64 * s : util;
  const titulo = (
    <Titulo
      texto={sobe ? "Maiores altas" : "Maiores quedas"}
      resto={info.curto}
      tamanho={D.titulo}
      jogo={jogo}
      s={s}
    />
  );
  // Aviso do geral: a regra da ordem e, se for o caso, os jogos que ficaram de fora.
  const aviso = geral ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 * s, fontSize: 22 * s, color: CLARO, lineHeight: 1.3, width: larguraHeroi, marginBottom: 14 * s }}>
      <div style={{ display: "flex" }}>Ordem pela variação % do rating no próprio jogo</div>
      {real.nota ? <div style={{ display: "flex", color: rgba("#ffffff", 0.6) }}>{real.nota}</div> : null}
      {r.semHistorico.length && r.comHistorico.length ? (
        <div style={{ display: "flex", color: rgba("#ffffff", 0.6) }}>{`Ainda sem histórico ${info.naJanela}: ${siglas(r.semHistorico)}`}</div>
      ) : null}
    </div>
  ) : null;

  let corpo: ReactNode;
  if (!itens.length) {
    const nenhum = r.comHistorico.length === 0;
    corpo = (
      <Vazio
        s={s}
        titulo={nenhum ? "Ainda sem histórico para este período" : sobe ? "Ninguém subiu no período" : "Ninguém caiu no período"}
        detalhe={
          nenhum
            ? geral
              ? `As variações aparecem quando cada jogo tiver coletas de ${info.rotulo} atrás.`
              : `As variações aparecem quando houver coletas de ${info.rotulo} atrás.`
            : ""
        }
      />
    );
  } else {
    const heroi = <Heroi item={itens[0]} geral={geral} largura={larguraHeroi} s={D.heroi} marcar={D.marcar} />;
    const resto = itens.slice(1);
    const lista = resto.length ? (
      <Lista itens={resto} inicio={2} geral={geral} largura={larguraLista} s={D.lista} colunas={resto.length > 4 ? D.colunas : 1} marcar={D.marcar} unidade={jogo.rating} nickPx={D.nick} />
    ) : null;
    corpo = D.lado ? (
      <div style={{ display: "flex", flex: 1, gap: 64 * s, alignItems: "stretch" }}>
        <div style={{ display: "flex", flexDirection: "column", width: larguraHeroi, justifyContent: "space-between" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {titulo}
            {aviso}
          </div>
          {heroi}
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: larguraLista, justifyContent: "center" }}>{lista}</div>
      </div>
    ) : (
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        {titulo}
        {aviso}
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: (formato === "stories" ? 40 : 22) * s }}>
          <div style={{ display: "flex", paddingBottom: (formato === "stories" ? 30 : 18) * s, borderBottom: "2px solid rgba(255,255,255,.14)" }}>{heroi}</div>
          {lista}
        </div>
      </div>
    );
  }
  return (
    <Moldura jogo={jogo} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodape}>
      {cabeca}
      {itens.length ? corpo : (
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {titulo}
          {aviso}
          {corpo}
        </div>
      )}
    </Moldura>
  );
}

/* ------------------------------------------------------------------ */
/* Legenda                                                             */
/* ------------------------------------------------------------------ */

export function legendaVariacao(alvo: JogoOuTodos, periodo: Periodo, modelo: ModeloVariacao): string {
  const geral = alvo === TODOS;
  const sobe = modelo === "subiu";
  const r = variacoes(alvo, periodo, sobe);
  const real = periodoReal(geral ? r.comHistorico : [buscarJogo(alvo)!], periodo);
  const info = { ...infoPeriodo(periodo), texto: r.comHistorico.length ? real.texto : infoPeriodo(periodo).texto };
  const nome = geral ? "no Top BR, somando todos os jogos" : `no ranking BR de ${buscarJogo(alvo)!.nome}`;
  if (!r.comHistorico.length) {
    return r.semHistorico.length
      ? `${geral ? "Os rankings do Top BR ainda não têm" : `O ranking BR de ${buscarJogo(alvo)!.nome} ainda não tem`} histórico para comparar ${info.texto}.`
      : `Ainda não há dados${geral ? "" : ` de ${buscarJogo(alvo)!.nome}`}.`;
  }
  if (!r.itens.length) return `Ninguém ${sobe ? "subiu" : "caiu"} de rating ${nome} ${info.texto}.`;
  const lista = r.itens
    .map((x, i) => {
      const quem = geral ? `${x.l.conta.nickNoJogo} (${x.jogo.sigla}${x.outraRaca ? `, ${x.outraRaca}` : ""})` : nickComRaca(x);
      const extra = geral ? `, ${pctComSinal(x.pct)}` : `, agora com ${x.l.atual.elo}`;
      return `${i + 1}. ${quem}: ${comSinal(x.pontos)} de ${x.jogo.rating}${extra}`;
    })
    .join("\n");
  const abre = sobe ? `📈 Quem mais subiu ${nome} ${info.texto}` : `📉 Quem mais caiu ${nome} ${info.texto}`;
  const regra = geral ? "\n(Ordem pela variação percentual do rating de cada um no próprio jogo, porque as escalas de MMR e ELO são diferentes.)" : "";
  const notaReal = geral && real.nota ? `\n${real.nota}.` : "";
  const notaRaca = r.itens.some((x) => x.outraRaca) ? `\n${NOTA_RACAS}` : "";
  const fora = geral && r.semHistorico.length ? `\nAinda sem histórico ${info.naJanela}: ${siglas(r.semHistorico)}.` : "";
  return `${abre}:\n${lista}${regra}${notaReal}${fora}${notaRaca}`;
}
