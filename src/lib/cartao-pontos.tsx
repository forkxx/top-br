// Cartão geral "Ganhos e perdas": os 10 maiores ganhos e as 10 maiores perdas de pontos de rating
// (ELO ou MMR) do período, num ranking único com todos os jogos do site. Desenhado pelo
// ImageResponse (Satori): só flexbox e estilos inline.
//
// Diferente do "Quem subiu / Quem caiu" geral (ordem pela variação percentual), aqui a ordem é pelos
// pontos crus ganhos ou perdidos. Como cada jogo tem a sua escala (o MMR do SC2 é bem maior que o
// ELO dos Age), o cartão e a legenda dizem o critério com todas as letras. Só entram jogos com
// histórico no período; os outros aparecem no aviso do cartão e da legenda.

import type { ReactNode } from "react";
import {
  AMARELO,
  AvatarCartao,
  CAI,
  CLARO,
  EspacoMarcar,
  IconeFaccaoCartao,
  Moldura,
  SOBE,
  STORIES_BASE,
  STORIES_TOPO,
  Triangulo,
  estiloVidro,
  racaAoLadoDoNick,
  rgba,
  TituloDuplo,
} from "./cartoes";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { GERAL, CabecaGeral, IconeJogo, TODOS, periodoReal, NOTA_RACAS, rodapeGeral, siglas, variacoes, type ItemVariacao } from "./cartoes-variacao";
import { faccaoVisivel } from "./faccoes";
import { comSinal } from "./formato";
import { JOGOS, infoPeriodo } from "./jogos";
import { temHistorico } from "./ranking";
import type { Jogo, Periodo } from "./tipos";

/** Quantos nomes em cada lado (ganhos e perdas). */
const MAXIMO = 10;

export interface ResultadoPontos {
  ganhos: ItemVariacao[];
  perdas: ItemVariacao[];
  comHistorico: Jogo[];
  semHistorico: Jogo[];
}

export function ganhosEPerdas(periodo: Periodo): ResultadoPontos {
  const g = variacoes(TODOS, periodo, true, "pontos");
  const p = variacoes(TODOS, periodo, false, "pontos");
  return { ganhos: g.itens.slice(0, MAXIMO), perdas: p.itens.slice(0, MAXIMO), comHistorico: g.comHistorico, semHistorico: g.semHistorico };
}

/** Em que períodos cada jogo já tem histórico (para o aviso ao Max e a legenda). */
export function historicoPorJogo() {
  return JOGOS.map((j) => ({ jogo: j, periodos: (["24h", "7d", "30d"] as Periodo[]).filter((p) => temHistorico(j.id, p)) }));
}

/* ------------------------------------------------------------------ */
/* Disposição por formato                                              */
/* ------------------------------------------------------------------ */

interface Disposicao {
  s: number;
  padding: string;
  px: number;
  titulo: number;
  /** Escala das linhas. */
  linha: number;
  /** Ganhos e perdas lado a lado (feed e 16:9) ou um embaixo do outro (stories). */
  lado: boolean;
  marcar: boolean;
  /** Tamanho fixo do nick, em px. */
  nick: number;
  /** Quantos nomes em cada lado. */
  n: number;
}

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  stories: { s: 1.2, padding: `${STORIES_TOPO}px 64px ${STORIES_BASE}px`, px: 64, titulo: 84, linha: 0.92, lado: false, marcar: true, nick: 30, n: 5 },
  feed: { s: 1, padding: "52px 56px 40px", px: 56, titulo: 60, linha: 0.86, lado: true, marcar: false, nick: 22, n: 10 },
  horizontal: { s: 1.1, padding: "52px 88px 40px", px: 88, titulo: 76, linha: 0.9, lado: true, marcar: false, nick: 28, n: 10 },
};

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

function Linha({ item, i, largura, s, marcar, nickPx }: { item: ItemVariacao; i: number; largura: number; s: number; marcar: boolean; nickPx: number }) {
  const { l, jogo } = item;
  const faccao = faccaoVisivel(jogo.id, racaAoLadoDoNick(l));
  const cor = item.pontos > 0 ? SOBE : CAI;
  const c = { gap: 12, pos: 40, avatar: 48, faccao: 34, jogo: 40, pilula: 150, valor: 124 };
  // Todos os nicks no mesmo tamanho; o que não couber termina em "…".
  const tamNick = nickPx;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: c.gap * s, lineHeight: 1, height: 62 * s, ...estiloVidro(s, largura) }}>
      <div style={{ display: "flex", width: c.pos * s, fontFamily: "Barlow, CJK", fontSize: 36 * s, color: AMARELO }}>{i}</div>
      <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={c.avatar * s} />
      <div style={{ display: "flex", alignItems: "center", gap: 8 * s, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: "hidden" }}>
        {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={c.faccao * s} /> : null}
        <div style={{ display: "block", fontWeight: 500, fontSize: tamNick, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.conta.nickNoJogo}</div>
      </div>
      <IconeJogo jogo={jogo} tamanho={c.jogo * s} />
      {marcar ? <EspacoMarcar altura={34 * s} traco={Math.max(2, 3 * s)} largura={c.pilula * s} estilo={{ flexShrink: 0 }} /> : null}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "center", width: c.valor * s, gap: 4 * s, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 * s, color: cor }}>
          <Triangulo tamanho={20 * s} cor={cor} paraBaixo={item.pontos < 0} />
          <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 36 * s }}>{comSinal(item.pontos)}</div>
        </div>
        <div style={{ display: "flex", fontSize: 16 * s, color: CLARO }}>{`${jogo.rating} · ${jogo.sigla}`}</div>
      </div>
    </div>
  );
}

/** Uma coluna: "10 maiores ganhos" (verde) ou "10 maiores perdas" (vermelho) e as linhas. */
function Bloco({ itens, sobe, largura, s, marcar, vazio, nickPx }: { itens: ItemVariacao[]; sobe: boolean; largura: number; s: number; marcar: boolean; vazio: string; nickPx: number }) {
  const cor = sobe ? SOBE : CAI;
  return (
    <div style={{ display: "flex", flexDirection: "column", width: largura, gap: 7 * s }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 * s, marginBottom: 6 * s }}>
        <Triangulo tamanho={30 * s} cor={cor} paraBaixo={!sobe} />
        <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 40 * s, lineHeight: 1, color: cor, letterSpacing: 1 }}>
          {sobe ? `${itens.length || MAXIMO} MAIORES GANHOS` : `${itens.length || MAXIMO} MAIORES PERDAS`}
        </div>
      </div>
      {itens.length ? (
        itens.map((it, k) => <Linha key={it.l.conta.id + it.jogo.id + (it.outraRaca ?? "")} item={it} i={k + 1} largura={largura} s={s} marcar={marcar} nickPx={nickPx} />)
      ) : (
        <div style={{ display: "flex", fontSize: 26 * s, color: CLARO, padding: `${12 * s}px 0` }}>{vazio}</div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cartão                                                              */
/* ------------------------------------------------------------------ */

export function elementoPontos({ periodo, formato }: { periodo: Periodo; formato: FormatoCartao }) {
  const info = infoPeriodo(periodo);
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s } = D;
  const util = dim.largura - 2 * D.px;
  const r = ganhosEPerdas(periodo);
  const real = periodoReal(r.comHistorico, periodo);
  const vao = (formato === "feed" ? 28 : 56) * s;
  const larguraBloco = D.lado ? Math.floor((util - vao) / 2) : util;

  // Título em duas linhas nos três formatos, com o período em amarelo (como em Maiores altas / Maiores quedas).
  const titulo = <TituloDuplo texto="Ganhos e perdas" resto={info.curto} tamanho={D.titulo} jogo={GERAL} margem={`${16 * s}px 0 ${10 * s}px`} />;
  const aviso = (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 * s, fontSize: (formato === "stories" ? 20 : 22) * s, color: CLARO, lineHeight: 1.3, marginBottom: 14 * s }}>
      {formato === "stories" ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex" }}>{`Ranking único por pontos de ELO/MMR ${real.curto}`}</div>
          <div style={{ display: "flex" }}>Cada jogo tem a sua escala de rating</div>
        </div>
      ) : (
        <div style={{ display: "flex" }}>{`Ranking único por pontos de ELO/MMR ${real.curto} · cada jogo tem a sua escala`}</div>
      )}
      {real.nota ? <div style={{ display: "flex", color: rgba("#ffffff", 0.6) }}>{real.nota}</div> : null}
      {r.semHistorico.length && r.comHistorico.length ? (
        <div style={{ display: "flex", color: rgba("#ffffff", 0.6) }}>{`Ainda sem histórico ${info.naJanela}: ${siglas(r.semHistorico)}`}</div>
      ) : null}
    </div>
  );

  let corpo: ReactNode;
  if (!r.comHistorico.length) {
    corpo = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 18 * s }}>
        <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 64 * s, lineHeight: 1.05 }}>Ainda sem histórico para este período</div>
        <div style={{ display: "flex", fontSize: 30 * s, color: CLARO, lineHeight: 1.35 }}>
          {`Os ganhos e perdas aparecem quando os jogos tiverem coletas de ${info.rotulo} atrás.`}
        </div>
      </div>
    );
  } else {
    const ganhos = <Bloco itens={r.ganhos.slice(0, D.n)} sobe largura={larguraBloco} s={D.linha} marcar={D.marcar} vazio="Ninguém ganhou pontos no período." nickPx={D.nick} />;
    const perdas = <Bloco itens={r.perdas.slice(0, D.n)} sobe={false} largura={larguraBloco} s={D.linha} marcar={D.marcar} vazio="Ninguém perdeu pontos no período." nickPx={D.nick} />;
    corpo = D.lado ? (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>
        <div style={{ display: "flex", gap: vao, alignItems: "flex-start" }}>
          {ganhos}
          {perdas}
        </div>
      </div>
    ) : (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-around" }}>
        {ganhos}
        {perdas}
      </div>
    );
  }

  return (
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodapeGeral(r.comHistorico.length ? r.comHistorico : r.semHistorico, true)}>
      <CabecaGeral jogos={r.comHistorico} s={s} direita={real.direita} />
      {titulo}
      {aviso}
      {corpo}
    </Moldura>
  );
}

/* ------------------------------------------------------------------ */
/* Legenda                                                             */
/* ------------------------------------------------------------------ */

export function legendaPontos(periodo: Periodo): string {
  const r = ganhosEPerdas(periodo);
  const real = periodoReal(r.comHistorico, periodo);
  const info = { ...infoPeriodo(periodo), texto: r.comHistorico.length ? real.texto : infoPeriodo(periodo).texto };
  if (!r.comHistorico.length) return `Os rankings do Top BR ainda não têm histórico para comparar ${info.texto}.`;
  const linha = (x: ItemVariacao, i: number) => `${i + 1}. ${x.l.conta.nickNoJogo} (${x.jogo.sigla}${x.outraRaca ? `, ${x.outraRaca}` : ""}): ${comSinal(x.pontos)} de ${x.jogo.rating}`;
  const partes = [`📊 Maiores ganhos e perdas de ELO/MMR no Top BR, todos os jogos juntos, ${info.texto}`];
  partes.push(r.ganhos.length ? `\n📈 Quem mais ganhou pontos:\n${r.ganhos.map(linha).join("\n")}` : "\n📈 Ninguém ganhou pontos no período.");
  partes.push(r.perdas.length ? `\n📉 Quem mais perdeu pontos:\n${r.perdas.map(linha).join("\n")}` : "\n📉 Ninguém perdeu pontos no período.");
  partes.push("\n(Ordem pelos pontos de rating ganhos ou perdidos. Cada jogo tem a sua escala: o MMR do StarCraft II, por exemplo, é bem maior que o ELO dos Age.)");
  if ([...r.ganhos, ...r.perdas].some((x) => x.outraRaca)) partes.push(NOTA_RACAS);
  if (real.nota) partes.push(`${real.nota}.`);
  if (r.semHistorico.length) partes.push(`Ainda sem histórico ${info.naJanela}: ${siglas(r.semHistorico)}.`);
  return partes.join("\n");
}

