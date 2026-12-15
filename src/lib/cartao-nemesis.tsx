// Cartões "Nêmesis BR" e "Nêmesis internacional": para cada brasileiro do ranking, o adversário brasileiro
// (ou estrangeiro) que mais tirou ELO dele no 1v1 em 24 horas, na semana ou no mês; as maiores perdas primeiro. Os dados
// vêm da coleta de partidas (dados/partidas/<jogo>.json, ver src/lib/partidas.ts).
// Mesmo desenho do "Maiores quedas" (cartoes-variacao.tsx), a pedido do Max: o 1º em destaque (foto, nick,
// perda enorme e o nêmesis com bandeira) e a lista dos seguintes; no 16:9 o destaque fica à esquerda.
// Stories 9:16, feed 1:1 e horizontal 16:9. O SC2 fica de fora: a ladder da CBSC2 não informa as partidas.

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
  STORIES_BASE,
  STORIES_TOPO,
  Triangulo,
  TituloDuplo,
  VIDRO_PX,
  caber,
  cartaoSemDados,
  estiloVidro,
  nickDoCartao,
  paraCartao,
  racaAoLadoDoNick,
  rgba,
  rodapeTexto,
} from "./cartoes";
import { Bandeira } from "./cartao-internacional";
import { faccaoVisivel } from "./faccoes";
import { buscarJogo } from "./jogos";
import { JOGOS_COM_PARTIDAS, nemesisDoJogo, type Rivalidade } from "./partidas";
import { rankingDoJogo, TAMANHO_AMPLIADO } from "./ranking";
import type { Jogo, JogoId, LinhaRanking } from "./tipos";

export { JOGOS_COM_PARTIDAS };

/** Cartões separados: o brasileiro ("br") e o estrangeiro ("int") que mais tirou ELO de cada brasileiro. */
export type OrigemNemesis = "br" | "int";
export const ORIGENS_NEMESIS: OrigemNemesis[] = ["br", "int"];

/** Períodos do cartão: 24 horas, 48 horas, a semana e o mês. */
export type PeriodoNemesis = "24h" | "48h" | "7d" | "30d";
export const PERIODOS_NEMESIS: PeriodoNemesis[] = ["24h", "48h", "7d", "30d"];
export type FormatoNemesis = "feed" | "stories" | "horizontal";
export const FORMATOS_NEMESIS: { id: FormatoNemesis; largura: number; altura: number }[] = [
  { id: "stories", largura: 1080, altura: 1920 },
  { id: "feed", largura: 1080, altura: 1080 },
  { id: "horizontal", largura: 1920, altura: 1080 },
];

const NOME: Record<OrigemNemesis, string> = { br: "Nêmesis BR", int: "Nêmesis internacional" };
const DO_PERIODO: Record<PeriodoNemesis, string> = { "24h": "do dia", "48h": "de 48 horas", "7d": "da semana", "30d": "do mês" };
const DIREITA: Record<PeriodoNemesis, string> = { "24h": "24 HORAS", "48h": "48 HORAS", "7d": "7 DIAS", "30d": "30 DIAS" };
const QUEM: Record<OrigemNemesis, string> = { br: "O brasileiro que mais tirou", int: "O estrangeiro que mais tirou" };

/** Rivalidades do cartão, com a linha do ranking de cada brasileiro (para foto e posição). */
export function rivalidadesDoCartao(jogoId: JogoId, periodo: PeriodoNemesis, origem: OrigemNemesis, max = 10): { r: Rivalidade; l: LinhaRanking }[] {
  if (!JOGOS_COM_PARTIDAS.includes(jogoId)) return [];
  const linhas = rankingDoJogo(jogoId, "7d", TAMANHO_AMPLIADO);
  const porConta = new Map(linhas.map((l) => [l.conta.id, l]));
  return nemesisDoJogo(jogoId, linhas.map((l) => l.conta), periodo, origem, max).map((r) => ({ r, l: porConta.get(r.conta.id)! }));
}

type Item = { r: Rivalidade; l: LinhaRanking };

/** Mesmas proporções do "Maiores quedas". */
interface Disposicao {
  s: number;
  padding: string;
  px: number;
  titulo: number;
  heroi: number;
  lista: number;
  n: number;
  lado: boolean;
  marcar: boolean;
  nick: number;
}
const DISPOSICAO: Record<FormatoNemesis, Disposicao> = {
  stories: { s: 1.25, padding: `${STORIES_TOPO}px 80px ${STORIES_BASE}px`, px: 80, titulo: 96, heroi: 0.9, lista: 1.12, n: 7, lado: false, marcar: true, nick: 34 },
  // No feed a lista é de uma coluna só (a coluna do nêmesis não cabe em duas): menos linhas.
  feed: { s: 1, padding: "56px 72px 44px", px: 72, titulo: 66, heroi: 0.8, lista: 0.84, n: 6, lado: false, marcar: false, nick: 26 },
  horizontal: { s: 1.1, padding: "72px 96px 56px", px: 96, titulo: 104, heroi: 1.0, lista: 1.0, n: 10, lado: true, marcar: false, nick: 30 },
};

/** Perda com triângulo para baixo, na cor da queda. */
function Valor({ pontos, tamanho, unidade }: { pontos: number; tamanho: number; unidade?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: tamanho * 0.14, color: CAI }}>
      <Triangulo tamanho={tamanho * 0.56} cor={CAI} paraBaixo />
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho, lineHeight: 1 }}>{`−${Math.abs(pontos)}`}</div>
      {unidade ? <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho * 0.42, lineHeight: 1, color: "#fff", marginLeft: tamanho * 0.04 }}>{unidade}</div> : null}
    </div>
  );
}

/** No lugar do "antes → agora" do Maiores quedas: quem é o nêmesis, com bandeira, e o placar do confronto. */
function QuemTirou({ r, s, largura }: { r: Rivalidade; s: number; largura: number }) {
  const n = r.nemesis;
  const t = 50 * s;
  const partidas = n.vitorias + n.derrotas;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 * s, paddingLeft: 22 * s, borderLeft: `${Math.max(2, 3 * s)}px solid ${rgba("#ffffff", 0.18)}`, fontFamily: "Barlow, CJK", lineHeight: 1, maxWidth: largura }}>
      <div style={{ display: "flex", fontSize: t * 0.5, color: CLARO, letterSpacing: 1 }}>{`NÊMESIS · ${n.vitorias}V ${n.derrotas}D EM ${partidas} ${partidas === 1 ? "PARTIDA" : "PARTIDAS"}`}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 * s }}>
        <Bandeira pais={n.pais} tamanho={t * 0.8} />
        <div style={{ display: "block", fontSize: t, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>{nickDoCartao(n.nick)}</div>
      </div>
    </div>
  );
}

/** O 1º em destaque: avatar grande, nick, perda enorme, o nêmesis e a posição atual. */
function Heroi({ item, jogo, largura, s, marcar }: { item: Item; jogo: Jogo; largura: number; s: number; marcar: boolean }) {
  const { l, r } = item;
  const faccao = faccaoVisivel(jogo.id, racaAoLadoDoNick(l));
  const avatar = 132 * s;
  const larguraTexto = largura - avatar - 28 * s;
  const tamNick = caber(l.conta.nickNoJogo, larguraTexto - (faccao ? 64 * s : 0), 92 * s);
  return (
    <div style={{ display: "flex", flexDirection: "column", width: largura }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28 * s }}>
        <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} uf={l.jogador.uf} tamanho={avatar} />
        <div style={{ display: "flex", flexDirection: "column", width: larguraTexto, gap: 8 * s }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 * s }}>
            {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={Math.round(54 * s)} /> : null}
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamNick, lineHeight: 1, whiteSpace: "nowrap", overflow: "hidden" }}>{l.conta.nickNoJogo}</div>
          </div>
          {marcar ? <EspacoMarcar altura={44 * s} traco={Math.max(2, 3 * s)} largura={260 * s} /> : null}
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 36 * s, rowGap: 16 * s, marginTop: 20 * s }}>
        <Valor pontos={r.nemesis.saldo} tamanho={150 * s} unidade={jogo.rating} />
        <QuemTirou r={r} s={s} largura={largura} />
      </div>
      <div style={{ display: "flex", fontSize: 30 * s, marginTop: 12 * s, color: CLARO }}>{`Agora #${l.atual.posicaoBR} do Brasil · ${l.atual.elo} de ${jogo.rating}`}</div>
    </div>
  );
}

/** Largura (escala 1) da coluna do nêmesis e da perda. */
const COLUNA_NEMESIS = 230;
const VALOR = 104;

function Linha({ item, i, largura, s, marcar, nickPx, jogo }: { item: Item; i: number; largura: number; s: number; marcar: boolean; nickPx: number; jogo: Jogo }) {
  const { l, r } = item;
  const n = r.nemesis;
  const faccao = faccaoVisivel(jogo.id, racaAoLadoDoNick(l));
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 * s, lineHeight: 1, height: 64 * s, ...estiloVidro(s, largura) }}>
      <div style={{ display: "flex", width: 42 * s, fontFamily: "Barlow, CJK", fontSize: 40 * s, color: AMARELO }}>{i}</div>
      <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={50 * s} />
      <div style={{ display: "flex", alignItems: "center", gap: 8 * s, flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, overflow: "hidden" }}>
        {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={38 * s} /> : null}
        <div style={{ display: "block", fontWeight: 500, fontSize: nickPx, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{l.conta.nickNoJogo}</div>
      </div>
      {marcar ? <EspacoMarcar altura={36 * s} traco={Math.max(2, 3 * s)} largura={120 * s} estilo={{ flexShrink: 0 }} /> : null}
      {/* Nêmesis: bandeira e nick, com o placar do confronto embaixo. */}
      <div style={{ display: "flex", flexDirection: "column", gap: 5 * s, width: COLUNA_NEMESIS * s, flexShrink: 0, overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 * s, minWidth: 0 }}>
          <Bandeira pais={n.pais} tamanho={20 * s} />
          <div style={{ display: "block", fontWeight: 700, fontSize: nickPx * 0.78, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nickDoCartao(n.nick)}</div>
        </div>
        <div style={{ display: "flex", fontSize: 17 * s, color: CLARO }}>{`${n.vitorias}V ${n.derrotas}D`}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 6 * s, width: VALOR * s, flexShrink: 0, color: CAI }}>
        <Triangulo tamanho={22 * s} cor={CAI} paraBaixo />
        <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 38 * s }}>{`−${Math.abs(n.saldo)}`}</div>
      </div>
    </div>
  );
}

function Lista({ itens, inicio, largura, s, marcar, nickPx, jogo }: { itens: Item[]; inicio: number; largura: number; s: number; marcar: boolean; nickPx: number; jogo: Jogo }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 * s, width: largura }}>
      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 12 * s, paddingRight: VIDRO_PX * s, fontFamily: "Barlow, CJK", fontSize: 21 * s, letterSpacing: 1.5, color: CLARO }}>
        <div style={{ display: "flex", width: COLUNA_NEMESIS * s }}>NÊMESIS</div>
        <div style={{ display: "flex", width: VALOR * s, justifyContent: "flex-end" }}>{jogo.rating}</div>
      </div>
      {itens.map((it, k) => (
        <Linha key={it.l.conta.id} item={it} i={inicio + k} largura={largura} s={s} marcar={marcar} nickPx={nickPx} jogo={jogo} />
      ))}
    </div>
  );
}

export function elementoNemesis({ jogoId, formato, periodo, origem }: { jogoId: JogoId; formato: FormatoNemesis; periodo: PeriodoNemesis; origem: OrigemNemesis }) {
  const jogo = buscarJogo(jogoId)!;
  const dim = FORMATOS_NEMESIS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s } = D;
  const itens = rivalidadesDoCartao(jogoId, periodo, origem, D.n).map((x) => ({ ...x, l: paraCartao(x.l) }));
  if (!itens.length) {
    return cartaoSemDados(jogo, dim.largura, dim.altura, {
      texto: JOGOS_COM_PARTIDAS.includes(jogoId) ? "Sem partidas guardadas ainda" : "A fonte não informa as partidas",
    });
  }
  const util = dim.largura - 2 * D.px;
  const larguraHeroi = D.lado ? Math.floor(util * 0.44) : util;
  const larguraLista = D.lado ? util - larguraHeroi - 64 * s : util;
  // "Nêmesis internacional" é longo: o título diminui para caber numa linha da coluna.
  const tamTitulo = Math.min(D.titulo, caber(NOME[origem], larguraHeroi, D.titulo));
  const titulo = <TituloDuplo texto={NOME[origem]} resto={DO_PERIODO[periodo]} tamanho={tamTitulo} jogo={jogo} margem={`${18 * s}px 0 ${10 * s}px`} />;
  const aviso = <div style={{ display: "flex", fontSize: 22 * s, color: CLARO, lineHeight: 1.3, marginBottom: 14 * s }}>{`${QUEM[origem]} ${jogo.rating} de cada brasileiro no 1v1`}</div>;
  const heroi = <Heroi item={itens[0]} jogo={jogo} largura={larguraHeroi} s={D.heroi} marcar={D.marcar} />;
  const resto = itens.slice(1);
  const lista = resto.length ? <Lista itens={resto} inicio={2} largura={larguraLista} s={D.lista} marcar={false} nickPx={D.nick} jogo={jogo} /> : null;
  const corpo: ReactNode = D.lado ? (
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
  return (
    <Moldura jogo={jogo} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita={DIREITA[periodo]} />
      {corpo}
    </Moldura>
  );
}
