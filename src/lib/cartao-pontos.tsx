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
  Triangulo,
  VIDRO_PX,
  estiloVidro,
  racaAoLadoDoNick,
  rgba,
  tituloCartao,
} from "./cartoes";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { GERAL, CabecaGeral, IconeJogo, TODOS, rodapeGeral, siglas, variacoes, type ItemVariacao } from "./cartoes-variacao";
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
}

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  stories: { s: 1.2, padding: "96px 64px 72px", px: 64, titulo: 92, linha: 0.84, lado: false, marcar: true },
  feed: { s: 1, padding: "52px 56px 40px", px: 56, titulo: 60, linha: 0.86, lado: true, marcar: false },
  horizontal: { s: 1.1, padding: "52px 88px 40px", px: 88, titulo: 76, linha: 0.9, lado: true, marcar: false },
};

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

function Linha({ item, i, largura, s, marcar }: { item: ItemVariacao; i: number; largura: number; s: number; marcar: boolean }) {
  const { l, jogo } = item;
  const faccao = faccaoVisivel(jogo.id, racaAoLadoDoNick(l));
  const cor = item.pontos > 0 ? SOBE : CAI;
  const c = { gap: 12, pos: 40, avatar: 48, faccao: 34, jogo: 40, pilula: 150, valor: 124 };
  const fixos = c.pos + c.avatar + (faccao ? c.faccao + 8 : 0) + c.jogo + (marcar ? c.pilula + c.gap : 0) + c.valor + c.gap * 4;
  const sobraNick = largura - 2 * VIDRO_PX * s - fixos * s;
  const tamNick = Math.max(16 * s, Math.min(32 * s, Math.floor(sobraNick / (l.conta.nickNoJogo.length * 0.64))));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: c.gap * s, lineHeight: 1, height: 62 * s, ...estiloVidro(s, largura) }}>
      <div style={{ display: "flex", width: c.pos * s, fontFamily: "Barlow", fontSize: 36 * s, color: AMARELO }}>{i}</div>
      <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={c.avatar * s} />
      <div style={{ display: "flex", alignItems: "center", gap: 8 * s, flexGrow: 1, flexShrink: 1, flexBasis: 0, overflow: "hidden" }}>
        {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={c.faccao * s} /> : null}
        <div style={{ display: "flex", fontWeight: 500, fontSize: tamNick, whiteSpace: "nowrap", overflow: "hidden" }}>{l.conta.nickNoJogo}</div>
      </div>
      <IconeJogo jogo={jogo} tamanho={c.jogo * s} />
      {marcar ? <EspacoMarcar altura={34 * s} traco={Math.max(2, 3 * s)} largura={c.pilula * s} estilo={{ flexShrink: 0 }} /> : null}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "center", width: c.valor * s, gap: 4 * s, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 * s, color: cor }}>
          <Triangulo tamanho={20 * s} cor={cor} paraBaixo={item.pontos < 0} />
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 36 * s }}>{comSinal(item.pontos)}</div>
        </div>
        <div style={{ display: "flex", fontSize: 16 * s, color: CLARO }}>{`${jogo.rating} · ${jogo.sigla}`}</div>
      </div>
    </div>
  );
}

/** Uma coluna: "10 maiores ganhos" (verde) ou "10 maiores perdas" (vermelho) e as linhas. */
function Bloco({ itens, sobe, largura, s, marcar, vazio }: { itens: ItemVariacao[]; sobe: boolean; largura: number; s: number; marcar: boolean; vazio: string }) {
  const cor = sobe ? SOBE : CAI;
  return (
    <div style={{ display: "flex", flexDirection: "column", width: largura, gap: 7 * s }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 * s, marginBottom: 6 * s }}>
        <Triangulo tamanho={30 * s} cor={cor} paraBaixo={!sobe} />
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 40 * s, lineHeight: 1, color: cor, letterSpacing: 1 }}>
          {sobe ? `${itens.length || MAXIMO} MAIORES GANHOS` : `${itens.length || MAXIMO} MAIORES PERDAS`}
        </div>
      </div>
      {itens.length ? (
        itens.map((it, k) => <Linha key={it.l.conta.id + it.jogo.id} item={it} i={k + 1} largura={largura} s={s} marcar={marcar} />)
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
  const vao = (formato === "feed" ? 28 : 56) * s;
  const larguraBloco = D.lado ? Math.floor((util - vao) / 2) : util;

  // No stories o título vai em duas linhas, com o período em amarelo (como no Quem subiu / Quem caiu).
  const titulo =
    formato === "stories" ? (
      <div style={{ display: "flex", flexDirection: "column", margin: `${16 * s}px 0 ${10 * s}px` }}>
        {tituloCartao("Maiores ganhos e perdas", D.titulo, GERAL, "0")}
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: D.titulo * 0.62, lineHeight: 1, color: AMARELO, marginTop: 6 * s }}>{info.curto}</div>
      </div>
    ) : (
      tituloCartao(`Maiores ganhos e perdas ${info.curto}`, D.titulo, GERAL, `${16 * s}px 0 ${8 * s}px`)
    );
  const aviso = (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 * s, fontSize: (formato === "stories" ? 20 : 22) * s, color: CLARO, lineHeight: 1.3, marginBottom: 14 * s }}>
      {formato === "stories" ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex" }}>{`Ranking único por pontos de ELO/MMR ${info.texto}`}</div>
          <div style={{ display: "flex" }}>Cada jogo tem a sua escala de rating</div>
        </div>
      ) : (
        <div style={{ display: "flex" }}>{`Ranking único por pontos de ELO/MMR ${info.texto} · cada jogo tem a sua escala`}</div>
      )}
      {r.semHistorico.length && r.comHistorico.length ? (
        <div style={{ display: "flex", color: rgba("#ffffff", 0.6) }}>{`Ainda sem histórico ${info.naJanela}: ${siglas(r.semHistorico)}`}</div>
      ) : null}
    </div>
  );

  let corpo: ReactNode;
  if (!r.comHistorico.length) {
    corpo = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 18 * s }}>
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 64 * s, lineHeight: 1.05 }}>Ainda sem histórico para este período</div>
        <div style={{ display: "flex", fontSize: 30 * s, color: CLARO, lineHeight: 1.35 }}>
          {`Os ganhos e perdas aparecem quando os jogos tiverem coletas de ${info.rotulo} atrás.`}
        </div>
      </div>
    );
  } else {
    const ganhos = <Bloco itens={r.ganhos} sobe largura={larguraBloco} s={D.linha} marcar={D.marcar} vazio="Ninguém ganhou pontos no período." />;
    const perdas = <Bloco itens={r.perdas} sobe={false} largura={larguraBloco} s={D.linha} marcar={D.marcar} vazio="Ninguém perdeu pontos no período." />;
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
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodapeGeral(r.comHistorico.length ? r.comHistorico : r.semHistorico)}>
      <CabecaGeral jogos={r.comHistorico} s={s} direita={info.rotulo.toUpperCase()} />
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
  const info = infoPeriodo(periodo);
  const r = ganhosEPerdas(periodo);
  if (!r.comHistorico.length) return `Os rankings do Top BR ainda não têm histórico para comparar ${info.texto}.`;
  const linha = (x: ItemVariacao, i: number) => `${i + 1}. ${x.l.conta.nickNoJogo} (${x.jogo.sigla}): ${comSinal(x.pontos)} de ${x.jogo.rating}`;
  const partes = [`📊 Maiores ganhos e perdas de ELO/MMR no Top BR, todos os jogos juntos, ${info.texto}`];
  partes.push(r.ganhos.length ? `\n📈 Quem mais ganhou pontos:\n${r.ganhos.map(linha).join("\n")}` : "\n📈 Ninguém ganhou pontos no período.");
  partes.push(r.perdas.length ? `\n📉 Quem mais perdeu pontos:\n${r.perdas.map(linha).join("\n")}` : "\n📉 Ninguém perdeu pontos no período.");
  partes.push("\n(Ordem pelos pontos de rating ganhos ou perdidos. Cada jogo tem a sua escala: o MMR do StarCraft II, por exemplo, é bem maior que o ELO dos Age.)");
  if (r.semHistorico.length) partes.push(`Ainda sem histórico ${info.naJanela}: ${siglas(r.semHistorico)}.`);
  return partes.join("\n");
}

