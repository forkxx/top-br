// Cartões "Nêmesis BR" e "Nêmesis internacional": para cada brasileiro do ranking, o adversário brasileiro (ou estrangeiro) que mais
// tirou ELO dele no 1v1 na semana ou no mês; as maiores perdas primeiro. Os dados vêm da coleta de
// partidas (dados/partidas/<jogo>.json, ver src/lib/partidas.ts). Feed 1:1 e stories 9:16.
// O SC2 fica de fora: a ladder da CBSC2 não informa as partidas.

import {
  AMARELO,
  AvatarCartao,
  CAI,
  CLARO,
  Cabeca,
  Moldura,
  STORIES_BASE,
  STORIES_TOPO,
  TituloDuplo,
  cartaoSemDados,
  estiloVidro,
  nickDoCartao,
  paraCartao,
  rgba,
  rodapeTexto,
} from "./cartoes";
import { Bandeira } from "./cartao-internacional";
import { buscarJogo } from "./jogos";
import { JOGOS_COM_PARTIDAS, nemesisDoJogo, type Rivalidade } from "./partidas";

/** Cartões separados: o brasileiro ("br") e o estrangeiro ("int") que mais tirou ELO de cada brasileiro. */
export type OrigemNemesis = "br" | "int";
export const ORIGENS_NEMESIS: OrigemNemesis[] = ["br", "int"];
import { rankingDoJogo, TAMANHO_AMPLIADO } from "./ranking";
import type { JogoId, LinhaRanking } from "./tipos";

export { JOGOS_COM_PARTIDAS };

/** Períodos do cartão: a semana e o mês. */
export type PeriodoNemesis = "7d" | "30d";
export const PERIODOS_NEMESIS: PeriodoNemesis[] = ["7d", "30d"];
export type FormatoNemesis = "feed" | "stories";
export const FORMATOS_NEMESIS: { id: FormatoNemesis; largura: number; altura: number }[] = [
  { id: "stories", largura: 1080, altura: 1920 },
  { id: "feed", largura: 1080, altura: 1080 },
];

const TITULO: Record<PeriodoNemesis, string> = { "7d": "da semana", "30d": "do mês" };
const NOME: Record<OrigemNemesis, string> = { br: "Nêmesis BR", int: "Nêmesis internacional" };
const QUEM: Record<OrigemNemesis, string> = { br: "O brasileiro que mais tirou", int: "O estrangeiro que mais tirou" };
const JANELA: Record<PeriodoNemesis, string> = { "7d": "últimos 7 dias", "30d": "últimos 30 dias" };
const MAXIMO: Record<FormatoNemesis, number> = { feed: 8, stories: 7 };

/** Rivalidades do cartão, com a linha do ranking de cada brasileiro (para foto e posição). */
export function rivalidadesDoCartao(jogoId: JogoId, periodo: PeriodoNemesis, origem: OrigemNemesis, max = 10): { r: Rivalidade; l: LinhaRanking }[] {
  if (!JOGOS_COM_PARTIDAS.includes(jogoId)) return [];
  const linhas = rankingDoJogo(jogoId, "7d", TAMANHO_AMPLIADO);
  const porConta = new Map(linhas.map((l) => [l.conta.id, l]));
  return nemesisDoJogo(jogoId, linhas.map((l) => l.conta), periodo, origem, max).map((r) => ({ r, l: porConta.get(r.conta.id)! }));
}

function Linha({ r, l, s, largura, i }: { r: Rivalidade; l: LinhaRanking; s: number; largura: number; i: number }) {
  const n = r.nemesis;
  const primeiro = i === 1;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 * s, lineHeight: 1, height: 88 * s, ...estiloVidro(s, largura) }}>
      <div style={{ display: "flex", width: 40 * s, fontFamily: "Barlow, CJK", fontSize: 40 * s, color: primeiro ? AMARELO : "#fff" }}>{i}</div>
      <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={58 * s} />
      <div style={{ display: "flex", flexDirection: "column", gap: 10 * s, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 * s, minWidth: 0 }}>
          <div style={{ display: "block", fontWeight: 500, fontSize: 28 * s, flexShrink: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.conta.nickNoJogo}</div>
          <div style={{ display: "flex", fontSize: 17 * s, color: CLARO, flexShrink: 0 }}>{`#${l.atual.posicaoBR} BR`}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 * s, minWidth: 0, fontSize: 19 * s, color: CLARO }}>
          <div style={{ display: "flex", flexShrink: 0 }}>Nêmesis:</div>
          <Bandeira pais={n.pais} tamanho={20 * s} />
          <div style={{ display: "block", fontWeight: 700, color: "#fff", flexShrink: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nickDoCartao(n.nick)}</div>
          <div style={{ display: "flex", flexShrink: 0 }}>{`· ${n.vitorias}V ${n.derrotas}D`}</div>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", width: 120 * s, flexShrink: 0, gap: 4 * s }}>
        <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 44 * s, color: CAI }}>{`−${Math.abs(n.saldo)}`}</div>
        <div style={{ display: "flex", fontSize: 13 * s, color: CLARO, letterSpacing: 1 }}>{buscarJogo(l.conta.jogoId)!.rating.toUpperCase()}</div>
      </div>
    </div>
  );
}

export function elementoNemesis({ jogoId, formato, periodo, origem }: { jogoId: JogoId; formato: FormatoNemesis; periodo: PeriodoNemesis; origem: OrigemNemesis }) {
  const jogo = buscarJogo(jogoId)!;
  const dim = FORMATOS_NEMESIS.find((f) => f.id === formato)!;
  const itens = rivalidadesDoCartao(jogoId, periodo, origem, MAXIMO[formato]).map((x) => ({ ...x, l: paraCartao(x.l) }));
  if (!itens.length) {
    return cartaoSemDados(jogo, dim.largura, dim.altura, {
      texto: JOGOS_COM_PARTIDAS.includes(jogoId) ? "Sem partidas guardadas ainda" : "A fonte não informa as partidas",
    });
  }
  const stories = formato === "stories";
  const s = stories ? 1.18 : 1;
  const px = 64;
  const largura = dim.largura - 2 * px;
  return (
    <Moldura
      jogo={jogo}
      largura={dim.largura}
      altura={dim.altura}
      padding={stories ? `${STORIES_TOPO}px ${px}px ${STORIES_BASE}px` : `52px ${px}px 40px`}
      s={s}
      rodapeDireita={rodapeTexto(jogo)}
    >
      <Cabeca jogo={jogo} s={s} direita="1v1" />
      <TituloDuplo texto={stories ? NOME[origem] : `${NOME[origem]} ${TITULO[periodo]}`} resto={stories ? TITULO[periodo] : undefined} tamanho={stories ? 92 : 66} jogo={jogo} margem={`${16 * s}px 0 ${8 * s}px`} />
      <div style={{ display: "flex", flexDirection: "column", fontSize: 21 * s, color: rgba("#ffffff", 0.72), lineHeight: 1.3, marginBottom: 16 * s }}>
        <div style={{ display: "flex" }}>{`${QUEM[origem]} ${jogo.rating} de cada brasileiro`}</div>
        <div style={{ display: "flex" }}>{`Saldo dos confrontos no 1v1 · ${JANELA[periodo]}`}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: (stories ? 10 : 7) * s }}>
        {itens.map((x, k) => (
          <Linha key={x.l.conta.id} r={x.r} l={x.l} s={stories ? s : 0.82} largura={largura} i={k + 1} />
        ))}
      </div>
    </Moldura>
  );
}
