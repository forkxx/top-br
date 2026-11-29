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
  Triangulo,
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
  tituloCartao,
} from "./cartoes";
import { FORMATOS, JOGO_TODOS, type FormatoCartao } from "./cartoes-config";
import { fonteDoJogo } from "./dados";
import { faccaoVisivel } from "./faccoes";
import { comSinal, diaMes } from "./formato";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { JOGOS, buscarJogo, infoPeriodo } from "./jogos";
import { dataDaColeta, rankingDoJogo } from "./ranking";
import type { Jogo, JogoId, LinhaRanking, Periodo } from "./tipos";

/** "todos" = cartão geral, com todos os jogos do site. */
export const TODOS = JOGO_TODOS;
export type JogoOuTodos = JogoId | typeof TODOS;
export type ModeloVariacao = "subiu" | "caiu";

export function ehJogoOuTodos(j: string): j is JogoOuTodos {
  return j === TODOS || JOGOS.some((x) => x.id === j);
}

/** Identidade visual do cartão geral: o verde da marca, sem ícone de jogo no fundo. */
const GERAL: Jogo = {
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
  const linhas = rankingDoJogo(jogoId, periodo);
  if (!linhas.length) return { itens: [], historico: null };
  if (linhas[0].semHistorico) return { itens: [], historico: false };
  const itens = linhas
    // Quem entrou no top durante o período não tem rating de partida comparável.
    .filter((l) => !l.novo && !l.semHistorico && (sobe ? l.variacaoElo > 0 : l.variacaoElo < 0))
    .map((l) => {
      const inicio = l.atual.elo - l.variacaoElo;
      return { l: paraCartao(l), jogo, pontos: l.variacaoElo, pct: inicio > 0 ? (l.variacaoElo / inicio) * 100 : 0 };
    });
  return { itens, historico: true };
}

/** Maiores altas (ou quedas) de rating: de um jogo, por pontos; de todos os jogos, por percentual. */
export function variacoes(alvo: JogoOuTodos, periodo: Periodo, sobe: boolean): ResultadoVariacao {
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
  const chave = (x: ItemVariacao) => (alvo === TODOS ? Math.abs(x.pct) : Math.abs(x.pontos));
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

const siglas = (js: Jogo[]) => js.map((j) => j.sigla).join(", ");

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
}

const DISPOSICAO: Record<FormatoCartao, DisposicaoVariacao> = {
  stories: { s: 1.25, padding: "130px 80px 110px", px: 80, titulo: 112, heroi: 1.0, lista: 1.06, n: 10, colunas: 1, lado: false, marcar: true },
  feed: { s: 1, padding: "56px 72px 44px", px: 72, titulo: 66, heroi: 0.8, lista: 0.84, n: 9, colunas: 2, lado: false, marcar: false },
  horizontal: { s: 1.1, padding: "72px 96px 56px", px: 96, titulo: 104, heroi: 1.12, lista: 1.0, n: 10, colunas: 1, lado: true, marcar: false },
  youtube: { s: 0.8, padding: "46px 60px 36px", px: 60, titulo: 74, heroi: 0.86, lista: 0.82, n: 6, colunas: 1, lado: true, marcar: false },
};

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

function IconeJogo({ jogo, tamanho }: { jogo: Jogo; tamanho: number }) {
  const icone = iconeJogoCartao(jogo.id);
  if (!icone) {
    return (
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: tamanho * 0.5, color: jogo.cor, width: tamanho, justifyContent: "center" }}>
        {jogo.sigla}
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
  return <img src={icone} width={tamanho} height={tamanho} alt="" style={{ width: tamanho, height: tamanho, flexShrink: 0 }} />;
}

/** Cabeçalho do cartão geral: os ícones dos jogos que entraram e "TODOS OS JOGOS". */
function CabecaGeral({ jogos, s, direita }: { jogos: Jogo[]; s: number; direita: string }) {
  // Todos os jogos do site; os que ainda não entraram na comparação ficam apagados.
  const dentro = new Set(jogos.map((j) => j.id));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 * s }}>
      <div style={{ display: "flex", alignItems: "center", gap: 4 * s, margin: `${-10 * s}px 0` }}>
        {JOGOS.map((j) => (
          <div key={j.id} style={{ display: "flex", opacity: dentro.has(j.id) ? 1 : 0.28 }}>
            <IconeJogo jogo={j} tamanho={44 * s} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flex: 1, fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 }}>TODOS OS JOGOS</div>
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 30 * s, color: CLARO }}>{direita}</div>
    </div>
  );
}

/** "+112" com triângulo, na cor da alta ou da queda. */
function Valor({ pontos, tamanho, unidade }: { pontos: number; tamanho: number; unidade?: string }) {
  const cor = pontos > 0 ? SOBE : CAI;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: tamanho * 0.14, color: cor }}>
      <Triangulo tamanho={tamanho * 0.56} cor={cor} paraBaixo={pontos < 0} />
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: tamanho, lineHeight: 1 }}>{comSinal(pontos)}</div>
      {unidade ? <div style={{ display: "flex", fontFamily: "Barlow", fontSize: tamanho * 0.42, lineHeight: 1, color: "#fff", marginLeft: tamanho * 0.04 }}>{unidade}</div> : null}
    </div>
  );
}

function textoPosicao(l: LinhaRanking) {
  const d = l.variacaoPosicao;
  if (d > 0) return `subiu ${d} ${d === 1 ? "posição" : "posições"}`;
  if (d < 0) return `caiu ${-d} ${d === -1 ? "posição" : "posições"}`;
  return "mesma posição";
}

/** O 1º da lista em destaque: avatar grande, nick, variação enorme e a situação atual. */
function Heroi({ item, geral, largura, s, marcar }: { item: ItemVariacao; geral: boolean; largura: number; s: number; marcar: boolean }) {
  const { l, jogo } = item;
  const faccao = faccaoVisivel(jogo.id, racaAoLadoDoNick(l));
  const avatar = 132 * s;
  const larguraTexto = largura - avatar - 28 * s;
  const sobraNick = larguraTexto - (faccao ? 64 * s : 0);
  const tamNick = caber(l.conta.nickNoJogo, sobraNick, 92 * s);
  const sub = geral
    ? `${pctComSinal(item.pct)} · #${l.atual.posicaoBR} do Brasil no ${jogo.sigla}`
    : `Agora #${l.atual.posicaoBR} do Brasil · ${textoPosicao(l)}`;
  return (
    <div style={{ display: "flex", flexDirection: "column", width: largura }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28 * s }}>
        <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} uf={l.jogador.uf} tamanho={avatar} />
        <div style={{ display: "flex", flexDirection: "column", width: larguraTexto, gap: 8 * s }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 * s }}>
            {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={Math.round(54 * s)} /> : null}
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: tamNick, lineHeight: 1, whiteSpace: "nowrap", overflow: "hidden" }}>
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
      <div style={{ display: "flex", marginTop: 20 * s }}>
        <Valor pontos={item.pontos} tamanho={150 * s} unidade={jogo.rating} />
      </div>
      <div style={{ display: "flex", fontSize: 30 * s, marginTop: 12 * s, color: CLARO }}>{sub}</div>
    </div>
  );
}

/** Uma linha da lista: posição na lista, avatar, raça e nick, jogo (geral), @ (stories) e a variação. */
function Linha({
  item,
  i,
  geral,
  largura,
  s,
  marcar,
}: {
  item: ItemVariacao;
  i: number;
  geral: boolean;
  largura: number;
  s: number;
  marcar: boolean;
}) {
  const { l, jogo } = item;
  const faccao = faccaoVisivel(jogo.id, racaAoLadoDoNick(l));
  const c = { gap: 12, pos: 42, avatar: 50, faccao: 38, jogo: 40, pilula: 150, valor: geral ? 128 : 118 };
  const fixos =
    c.pos + c.avatar + (faccao ? c.faccao + 8 : 0) + (geral ? c.jogo + c.gap : 0) + (marcar ? c.pilula + c.gap : 0) + c.valor + c.gap * 3;
  const sobraNick = largura - 2 * VIDRO_PX * s - fixos * s;
  const tamNick = Math.max(18 * s, Math.min(32 * s, Math.floor(sobraNick / (l.conta.nickNoJogo.length * 0.58))));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: c.gap * s, lineHeight: 1, height: 64 * s, ...estiloVidro(s, largura) }}>
      <div style={{ display: "flex", width: c.pos * s, fontFamily: "Barlow", fontSize: 40 * s, color: AMARELO }}>{i}</div>
      <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={c.avatar * s} />
      <div style={{ display: "flex", alignItems: "center", gap: 8 * s, flexGrow: 1, flexShrink: 1, flexBasis: 0, overflow: "hidden" }}>
        {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={c.faccao * s} /> : null}
        <div style={{ display: "flex", fontWeight: 500, fontSize: tamNick, whiteSpace: "nowrap", overflow: "hidden" }}>{l.conta.nickNoJogo}</div>
      </div>
      {geral ? <IconeJogo jogo={jogo} tamanho={c.jogo * s} /> : null}
      {marcar ? <EspacoMarcar altura={36 * s} traco={Math.max(2, 3 * s)} largura={c.pilula * s} estilo={{ flexShrink: 0 }} /> : null}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "center", width: c.valor * s, gap: 4 * s }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 * s, color: item.pontos > 0 ? SOBE : CAI }}>
          <Triangulo tamanho={22 * s} cor={item.pontos > 0 ? SOBE : CAI} paraBaixo={item.pontos < 0} />
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 38 * s }}>{comSinal(item.pontos)}</div>
        </div>
        <div style={{ display: "flex", fontSize: 17 * s, color: CLARO }}>{geral ? `${jogo.rating} · ${pctComSinal(item.pct)}` : `${jogo.rating} · #${l.atual.posicaoBR}`}</div>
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
}: {
  itens: ItemVariacao[];
  inicio: number;
  geral: boolean;
  largura: number;
  s: number;
  colunas: number;
  marcar: boolean;
}) {
  const porColuna = Math.ceil(itens.length / colunas);
  const vao = 28 * s;
  const larguraColuna = Math.floor((largura - vao * (colunas - 1)) / colunas);
  return (
    <div style={{ display: "flex", gap: vao, width: largura, alignItems: "flex-start" }}>
      {Array.from({ length: colunas }, (_, c) => (
        <div key={c} style={{ display: "flex", flexDirection: "column", gap: 8 * s, width: larguraColuna }}>
          {itens.slice(c * porColuna, (c + 1) * porColuna).map((it, k) => (
            <Linha key={it.l.conta.id} item={it} i={inicio + c * porColuna + k} geral={geral} largura={larguraColuna} s={s} marcar={marcar} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Vazio({ titulo, detalhe, s }: { titulo: string; detalhe: string; s: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 18 * s }}>
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 64 * s, lineHeight: 1.05 }}>{titulo}</div>
      {detalhe ? <div style={{ display: "flex", fontSize: 30 * s, color: CLARO, lineHeight: 1.35 }}>{detalhe}</div> : null}
    </div>
  );
}

/** Título "Maiores altas da semana": numa linha se couber, senão em duas (a 2ª em amarelo). */
function Titulo({ texto, resto, tamanho, largura, jogo, s }: { texto: string; resto: string; tamanho: number; largura: number; jogo: Jogo; s: number }) {
  const umaLinha = (texto.length + 1 + resto.length) * 0.5 * tamanho <= largura;
  if (umaLinha) return tituloCartao(`${texto} ${resto}`, tamanho, jogo, `${18 * s}px 0 ${10 * s}px`);
  return (
    <div style={{ display: "flex", flexDirection: "column", margin: `${18 * s}px 0 ${10 * s}px` }}>
      {tituloCartao(texto, tamanho, jogo, "0")}
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: tamanho * 0.62, lineHeight: 1, color: AMARELO, marginTop: 6 * s }}>{resto}</div>
    </div>
  );
}

function rodapeGeral(jogos: Jogo[]) {
  const fontes = [...new Set(jogos.map((j) => fonteDoJogo(j.id) ?? j.fonte))];
  const datas = jogos.map((j) => dataDaColeta(j.id)).filter((d): d is Date => !!d);
  const data = datas.length ? new Date(Math.max(...datas.map((d) => d.getTime()))) : null;
  return fontes.length ? `Dados: ${fontes.join(", ")}${data ? ` · ${diaMes(data)}` : ""}` : "";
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

  const cabeca = geral ? (
    <CabecaGeral jogos={r.comHistorico} s={s} direita={info.rotulo.toUpperCase()} />
  ) : (
    <Cabeca jogo={jogo} s={s} direita={info.rotulo.toUpperCase()} />
  );
  const rodape = geral ? rodapeGeral(r.comHistorico.length ? r.comHistorico : r.semHistorico) : rodapeTexto(jogo);
  const larguraHeroi = D.lado ? Math.floor(util * 0.44) : util;
  const larguraLista = D.lado ? util - larguraHeroi - 64 * s : util;
  const titulo = (
    <Titulo
      texto={sobe ? "Maiores altas" : "Maiores quedas"}
      resto={info.curto}
      tamanho={D.titulo}
      largura={larguraHeroi}
      jogo={jogo}
      s={s}
    />
  );
  // Aviso do geral: a regra da ordem e, se for o caso, os jogos que ficaram de fora.
  const aviso = geral ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 * s, fontSize: 22 * s, color: CLARO, lineHeight: 1.3, width: larguraHeroi, marginBottom: 14 * s }}>
      <div style={{ display: "flex" }}>Ordem pela variação % do rating no próprio jogo</div>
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
      <Lista itens={resto} inicio={2} geral={geral} largura={larguraLista} s={D.lista} colunas={resto.length > 4 ? D.colunas : 1} marcar={D.marcar} />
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
  const info = infoPeriodo(periodo);
  const r = variacoes(alvo, periodo, sobe);
  const nome = geral ? "no Top BR, somando todos os jogos" : `no ranking BR de ${buscarJogo(alvo)!.nome}`;
  if (!r.comHistorico.length) {
    return r.semHistorico.length
      ? `${geral ? "Os rankings do Top BR ainda não têm" : `O ranking BR de ${buscarJogo(alvo)!.nome} ainda não tem`} histórico para comparar ${info.texto}.`
      : `Ainda não há dados${geral ? "" : ` de ${buscarJogo(alvo)!.nome}`}.`;
  }
  if (!r.itens.length) return `Ninguém ${sobe ? "subiu" : "caiu"} de rating ${nome} ${info.texto}.`;
  const lista = r.itens
    .map((x, i) => {
      const quem = geral ? `${x.l.conta.nickNoJogo} (${x.jogo.sigla})` : x.l.conta.nickNoJogo;
      const extra = geral ? `, ${pctComSinal(x.pct)}` : `, agora #${x.l.atual.posicaoBR}`;
      return `${i + 1}. ${quem}: ${comSinal(x.pontos)} de ${x.jogo.rating}${extra}`;
    })
    .join("\n");
  const abre = sobe ? `📈 Quem mais subiu ${nome} ${info.texto}` : `📉 Quem mais caiu ${nome} ${info.texto}`;
  const regra = geral ? "\n(Ordem pela variação percentual do rating de cada um no próprio jogo, porque as escalas de MMR e ELO são diferentes.)" : "";
  const fora = geral && r.semHistorico.length ? `\nAinda sem histórico ${info.naJanela}: ${siglas(r.semHistorico)}.` : "";
  return `${abre}:\n${lista}${regra}${fora}`;
}
