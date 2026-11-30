// Cartão "Quem mais vence": o top 10 de aproveitamento (vitórias ÷ partidas) do ranking BR de cada
// jogo, com um mínimo de partidas para não premiar quem jogou pouco. Desenhado pelo ImageResponse
// (Satori): só flexbox e estilos inline.
//
// As vitórias e derrotas vêm da coleta. No WC3 e no AoE4 são da temporada atual; no AoM e no AoE2 a
// fonte dá o total do ladder 1v1 inteiro, por isso o mínimo de partidas é maior nesses dois e o
// cartão e a legenda dizem de onde vem o número. O SC2 fica de fora: a ladder da CBSC2 não traz V/D.

import type { ReactNode } from "react";
import {
  AMARELO,
  AvatarCartao,
  CLARO,
  Cabeca,
  EspacoMarcar,
  IconeFaccaoCartao,
  Moldura,
  SOBE,
  STORIES_BASE,
  STORIES_TOPO,
  TituloDuplo,
  cartaoSemDados,
  estiloVidro,
  paraCartao,
  racaAoLadoDoNick,
  rgba,
  rodapeTexto,
} from "./cartoes";
import { FORMATOS, JOGOS_VITORIAS, type FormatoCartao } from "./cartoes-config";
import { infoDoSnapshot } from "./dados";
import { faccaoVisivel } from "./faccoes";
import { buscarJogo } from "./jogos";
import { rankingDoJogo, snapshotAtual } from "./ranking";
import type { JogoId, LinhaRanking } from "./tipos";

export { JOGOS_VITORIAS };

export function temVitorias(jogoId: JogoId) {
  return JOGOS_VITORIAS.includes(jogoId);
}

/** Mínimo de partidas para entrar: maior onde a fonte soma o ladder inteiro (AoM e AoE2). */
const MINIMO: Partial<Record<JogoId, number>> = { wc3: 50, aoe4: 40, aom: 100, aoe2: 100 };
/** Onde as partidas são só da temporada atual. */
const DA_TEMPORADA: JogoId[] = ["wc3", "aoe4"];

const MAXIMO = 10;

export interface ItemVitorias {
  l: LinhaRanking;
  partidas: number;
  /** Aproveitamento de 0 a 1. */
  taxa: number;
}

/** "71,0%" */
export const porcento = (taxa: number) => `${(taxa * 100).toFixed(1).replace(".", ",")}%`;
const milhar = (n: number) => n.toLocaleString("pt-BR");

/** De onde vêm as partidas, para o cartão e a legenda. */
export function origemPartidas(jogoId: JogoId) {
  if (!DA_TEMPORADA.includes(jogoId)) return "partidas do ladder 1v1 inteiro";
  const atual = snapshotAtual(jogoId);
  const t = atual ? infoDoSnapshot(atual.id)?.temporada : null;
  return t ? `partidas da temporada ${t}` : "partidas da temporada";
}

export function minimoPartidas(jogoId: JogoId) {
  return MINIMO[jogoId] ?? 50;
}

/** Top 10 de aproveitamento entre os jogadores do ranking BR com o mínimo de partidas. */
export function quemMaisVence(jogoId: JogoId, max = MAXIMO): ItemVitorias[] {
  if (!temVitorias(jogoId)) return [];
  const minimo = minimoPartidas(jogoId);
  return rankingDoJogo(jogoId, "7d")
    .map((l) => ({ l, partidas: l.atual.vitorias + l.atual.derrotas }))
    .filter((x) => x.partidas >= minimo)
    .map((x) => ({ ...x, taxa: x.l.atual.vitorias / x.partidas }))
    .sort((a, b) => b.taxa - a.taxa || b.l.atual.vitorias - a.l.atual.vitorias || a.l.atual.posicaoBR - b.l.atual.posicaoBR)
    .slice(0, max);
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
  /** Duas colunas de 5 (16:9) ou uma coluna de 10. */
  colunas: 1 | 2;
  marcar: boolean;
  nick: number;
}

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  stories: { s: 1.2, padding: `${STORIES_TOPO}px 64px ${STORIES_BASE}px`, px: 64, titulo: 96, linha: 1.02, colunas: 1, marcar: true, nick: 32 },
  feed: { s: 1, padding: "52px 64px 40px", px: 64, titulo: 66, linha: 0.8, colunas: 1, marcar: false, nick: 28 },
  horizontal: { s: 1.1, padding: "56px 88px 44px", px: 88, titulo: 88, linha: 1.16, colunas: 2, marcar: false, nick: 32 },
};

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

function Linha({ item, i, largura, s, marcar, nickPx }: { item: ItemVitorias; i: number; largura: number; s: number; marcar: boolean; nickPx: number }) {
  const { l, taxa } = item;
  const jogoId = l.conta.jogoId;
  const faccao = faccaoVisivel(jogoId, racaAoLadoDoNick(l));
  const primeiro = i === 1;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 * s, lineHeight: 1, height: 84 * s, ...estiloVidro(s, largura) }}>
      <div style={{ display: "flex", width: 44 * s, fontFamily: "Barlow, CJK", fontSize: 44 * s, color: primeiro ? AMARELO : "#fff" }}>{i}</div>
      <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={58 * s} />
      <div style={{ display: "flex", flexDirection: "column", gap: 9 * s, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 * s, minWidth: 0 }}>
          {faccao ? <IconeFaccaoCartao jogoId={jogoId} faccao={faccao} tamanho={30 * s} /> : null}
          <div style={{ display: "block", fontWeight: 500, fontSize: nickPx, flexShrink: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.conta.nickNoJogo}</div>
          <div style={{ display: "flex", fontSize: 17 * s, color: CLARO, flexShrink: 0 }}>{`#${l.atual.posicaoBR} BR`}</div>
          {/* Vitórias e derrotas na ponta direita da linha do nick. */}
          <div style={{ display: "flex", flexGrow: 1, justifyContent: "flex-end", fontSize: 17 * s, color: CLARO, flexShrink: 0, paddingLeft: 8 * s }}>{`${milhar(l.atual.vitorias)}V · ${milhar(l.atual.derrotas)}D`}</div>
        </div>
        {/* Barra do aproveitamento. */}
        <div style={{ display: "flex", height: 12 * s, borderRadius: 6 * s, background: "rgba(255,255,255,0.14)", overflow: "hidden" }}>
          <div style={{ display: "flex", width: `${Math.round(taxa * 1000) / 10}%`, height: "100%", borderRadius: 6 * s, background: primeiro ? AMARELO : SOBE }} />
        </div>
      </div>
      {marcar ? <EspacoMarcar altura={34 * s} traco={Math.max(2, 3 * s)} largura={140 * s} estilo={{ flexShrink: 0 }} /> : null}
      <div style={{ display: "flex", justifyContent: "flex-end", width: 128 * s, flexShrink: 0, fontFamily: "Barlow, CJK", fontSize: 44 * s, color: primeiro ? AMARELO : SOBE }}>
        {porcento(taxa)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cartão                                                              */
/* ------------------------------------------------------------------ */

export function elementoVitorias({ jogoId, formato }: { jogoId: JogoId; formato: FormatoCartao }) {
  const jogo = buscarJogo(jogoId)!;
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const itens = quemMaisVence(jogoId).map((x) => ({ ...x, l: paraCartao(x.l) }));
  if (!itens.length) return cartaoSemDados(jogo, dim.largura, dim.altura, { texto: temVitorias(jogoId) ? "Sem dados ainda" : "A fonte não informa vitórias" });
  const D = DISPOSICAO[formato];
  const { s } = D;
  const util = dim.largura - 2 * D.px;
  const vao = 32 * s;
  const largura = D.colunas === 2 ? Math.floor((util - vao) / 2) : util;
  const linha = (it: ItemVitorias, k: number) => (
    <Linha key={it.l.conta.id} item={it} i={k + 1} largura={largura} s={D.linha} marcar={D.marcar} nickPx={D.nick} />
  );

  // Duas partes: o critério e o mínimo. No stories, uma em cada linha, para não quebrar no meio.
  const criterio = "Vitórias ÷ partidas no ranking BR";
  const minimo = `mínimo de ${minimoPartidas(jogoId)} ${origemPartidas(jogoId)}`;
  let corpo: ReactNode;
  if (D.colunas === 2) {
    const metade = Math.ceil(itens.length / 2);
    corpo = (
      <div style={{ display: "flex", gap: vao, alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 * s }}>{itens.slice(0, metade).map((it, k) => linha(it, k))}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 * s }}>{itens.slice(metade).map((it, k) => linha(it, k + metade))}</div>
      </div>
    );
  } else {
    corpo = <div style={{ display: "flex", flexDirection: "column", gap: (formato === "stories" ? 12 : 7) * s }}>{itens.map(linha)}</div>;
  }

  return (
    <Moldura jogo={jogo} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita="APROVEITAMENTO" />
      <TituloDuplo texto="Quem mais vence" tamanho={D.titulo} jogo={jogo} margem={`${16 * s}px 0 ${8 * s}px`} />
      <div style={{ display: "flex", flexDirection: "column", fontSize: (formato === "stories" ? 22 : 21) * s, color: rgba("#ffffff", 0.72), lineHeight: 1.3, marginBottom: 16 * s }}>
        {(formato === "stories" ? [criterio, minimo.charAt(0).toUpperCase() + minimo.slice(1)] : [`${criterio} · ${minimo}`]).map((t) => (
          <div key={t} style={{ display: "flex" }}>{t}</div>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center" }}>{corpo}</div>
    </Moldura>
  );
}

/* ------------------------------------------------------------------ */
/* Legenda                                                             */
/* ------------------------------------------------------------------ */

export function legendaVitorias(jogoId: JogoId): string {
  const jogo = buscarJogo(jogoId)!;
  if (!temVitorias(jogoId)) return `A fonte do ${jogo.nome} não informa vitórias e derrotas, então não há cartão de aproveitamento.`;
  const itens = quemMaisVence(jogoId);
  if (!itens.length) return "";
  const linhas = itens.map(
    (x, i) => `${i + 1}. ${x.l.conta.nickNoJogo}: ${porcento(x.taxa)} (${milhar(x.l.atual.vitorias)}V–${milhar(x.l.atual.derrotas)}D) · #${x.l.atual.posicaoBR} BR`,
  );
  const partes = [`🏆 Quem mais vence no ${jogo.nome}: os brasileiros com o melhor aproveitamento (vitórias ÷ partidas)`, "", ...linhas, ""];
  partes.push(`Entre os jogadores do ranking BR com pelo menos ${minimoPartidas(jogoId)} ${origemPartidas(jogoId)}.`);
  const surpresa = itens.find((x) => x.l.atual.posicaoBR > 10);
  if (surpresa) partes.push(`Destaque: ${surpresa.l.conta.nickNoJogo} é só o #${surpresa.l.atual.posicaoBR} do Brasil no ${jogo.rating}, mas vence ${porcento(surpresa.taxa)} das partidas.`);
  partes.push("Ranking completo: forkxx.github.io/top-br");
  return partes.join("\n");
}
