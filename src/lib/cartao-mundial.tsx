// Cartão "Brasil no mundial": quantos brasileiros estão no top 10, 100 e 500 do ranking
// mundial de cada jogo, com os mesmos números da página Mundial (lib/mundial.ts), e quem são: todos do
// top 10 e do top 100 (até 10) e os 5 melhores do top 500, pela posição mundial. Jogo sem posição
// mundial nos dados fica de fora, com a nota da página. No SC2 a posição é estimada pelo MMR no
// SC2Pulse: o painel dele leva "POSIÇÃO ESTIMADA" e as posições saem como "~#145". Desenhado pelo ImageResponse
// (Satori): só flexbox e estilos inline. Sai em stories 9:16, feed 1:1 e horizontal 16:9.

import type { ReactElement } from "react";
import { AvatarCartao, BandeiraBR, CAI, CLARO, Cabeca, SOBE, STORIES_BASE, STORIES_TOPO, Moldura, nickDoCartao, chaveFundo, prepararCamada, rgba, svgFundoJogo } from "./cartoes";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { GERAL } from "./cartoes-variacao";
import { misturar } from "./carta";
import { fonteDoJogo } from "./dados";
import { diaMes, diaMesHora } from "./formato";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { JOGOS, buscarJogo } from "./jogos";
import { resumoHoje } from "./hoje";
import { mundialDoJogo, type MundialDoJogo } from "./mundial";
import type { Jogo } from "./tipos";

/** Desenha uma vez o fundo verde do cartão em cada formato. */
export async function prepararCamadasMundial() {
  await Promise.all(FORMATOS.map((f) => prepararCamada(chaveFundo(GERAL, f.largura, f.altura), f.largura, f.altura, () => svgFundoJogo(GERAL, f.largura, f.altura))));
}

function dadosMundial() {
  // Todos os brasileiros com posição mundial (não só os 25 da tabela), para listar o top 100 inteiro.
  const todos = JOGOS.map((j) => mundialDoJogo(j.id, 1000));
  // Ordem dos painéis: o ranking mais movimentado do dia primeiro, pela mesma pontuação de agitação
  // do painel Hoje (lib/hoje.ts). Jogo sem coleta de 24 h atrás vai para o fim; empate segue a ordem de JOGOS.
  const resumos = new Map(JOGOS.map((j) => [j.id, resumoHoje(j.id)]));
  const com = todos
    .filter((m) => m.temPosicao)
    .sort((a, b) => {
      const ra = resumos.get(a.jogoId)!;
      const rb = resumos.get(b.jogoId)!;
      return Number(rb.temDados) - Number(ra.temDados) || rb.agitacao - ra.agitacao || rb.giro - ra.giro;
    })
    .map((m) => ({ m, jogo: buscarJogo(m.jogoId)! }));
  const sem = todos.filter((m) => !m.temPosicao).map((m) => ({ m, jogo: buscarJogo(m.jogoId)! }));
  const datas = com.map(({ m }) => m.coletadoEm).filter((d): d is string => !!d).map((d) => new Date(d).getTime());
  const data = datas.length ? new Date(Math.max(...datas)) : null;
  const fontes = [...new Set(com.flatMap(({ jogo }) => [fonteDoJogo(jogo.id) ?? jogo.fonte, ...(jogo.posicaoMundialEstimada ? ["SC2Pulse"] : [])]))];
  return { com, sem, data, fontes };
}

function rodape(fontes: string[], data: Date | null, curto = false) {
  const quem = curto && fontes.length > 2 ? `${fontes.length} fontes` : fontes.join(", ");
  return fontes.length ? `Dados: ${quem}${data ? ` · ${diaMesHora(data)}` : ""}` : "";
}

/** "StarCraft II fica de fora: a CBSC2 não informa a posição mundial." */
function notaFora(sem: { jogo: Jogo }[]) {
  if (!sem.length) return "";
  const nomes = sem.map(({ jogo }) => jogo.nome).join(", ");
  const sc2 = sem.length === 1 && sem[0].jogo.id === "sc2";
  return sc2
    ? `${nomes} fica de fora: a ladder da CBSC2 não informa a posição mundial.`
    : `${nomes} ${sem.length > 1 ? "ficam" : "fica"} de fora: a fonte não informa a posição mundial.`;
}

/** Selo do jogo: ícone e sigla sobre a cor do jogo, como na página Mundial. */
export function SeloJogo({ jogo, s }: { jogo: Jogo; s: number }) {
  const icone = iconeJogoCartao(jogo.id);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10 * s,
        height: 54 * s,
        padding: `0 ${18 * s}px 0 ${8 * s}px`,
        borderRadius: 14 * s,
        background: `linear-gradient(160deg, ${misturar(jogo.cor, "#ffffff", 0.18)}, ${jogo.cor})`,
        color: jogo.corTexto,
        fontFamily: "Barlow, CJK",
        fontSize: 32 * s,
        letterSpacing: 1,
        boxShadow: `0 0 ${24 * s}px ${rgba(jogo.cor, 0.45)}`,
      }}
    >
      {icone ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
        <img src={icone} width={42 * s} height={42 * s} alt="" style={{ width: 42 * s, height: 42 * s }} />
      ) : null}
      {jogo.sigla.toUpperCase()}
    </div>
  );
}

/** Painel de um jogo: borda superior na cor do jogo e fundo escuro translúcido. */
export function estiloPainel(jogo: Jogo, s: number) {
  return {
    display: "flex",
    borderRadius: 22 * s,
    border: `${1.5 * s}px solid rgba(255,255,255,0.14)`,
    borderTopWidth: 6 * s,
    borderTopColor: jogo.cor,
    backgroundColor: "rgba(4,10,7,0.62)",
    backgroundImage: `linear-gradient(180deg, ${rgba(jogo.cor, 0.16)} 0%, ${rgba(jogo.cor, 0)} 55%)`,
    // Brilho na cor do jogo em volta do painel.
    boxShadow: `0 0 ${46 * s}px ${rgba(jogo.cor, 0.55)}`,
    position: "relative",
    overflow: "hidden",
  } as const;
}

/** Faixas contadas no cartão (o top 1000 fica de fora). */
const FAIXAS_CARTAO = [10, 100, 500];

/** Quantos brasileiros aparecem por jogo: os melhores pela posição mundial, numa lista única. */
const NOMES_POR_JOGO = 15;

interface NomeLista {
  nick: string;
  mundial: number;
  fotoUrl: string | null;
  var7: number | null;
}

/** Contagem de brasileiros no top 10, 100 e 500 do jogo. */
function contagens(m: MundialDoJogo) {
  return FAIXAS_CARTAO.map((ate) => ({ ate, total: m.faixas.find((f) => f.ate === ate)?.total ?? 0 }));
}

/** Os melhores brasileiros do jogo no ranking mundial, sem divisão por faixa. */
function melhores(m: MundialDoJogo, max = NOMES_POR_JOGO): NomeLista[] {
  return m.linhas
    .filter((x) => x.mundial <= FAIXAS_CARTAO[FAIXAS_CARTAO.length - 1])
    .slice(0, max)
    .map((x) => ({ nick: nickDoCartao(x.linha.nick), mundial: x.mundial, fotoUrl: x.linha.fotoUrl, var7: x.variacao7d }));
}

function Numero({ total, tamanho, jogo }: { total: number; tamanho: number; jogo: Jogo }) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Barlow, CJK",
        fontSize: tamanho,
        lineHeight: 1,
        color: total > 0 ? "#ffffff" : rgba("#ffffff", 0.35),
        textShadow: total > 0 ? `0 0 ${tamanho * 0.35}px ${rgba(misturar(jogo.cor, "#ffffff", 0.25), 0.7)}` : "none",
      }}
    >
      {String(total)}
    </div>
  );
}

/** Largura (na escala 1) da variação mundial em 7 dias no fim de cada linha. */
const LARGURA_VAR = 40;

/** Posições mundiais ganhas (▲) ou perdidas (▼) em 7 dias; "–" sem histórico ou sem mudança. */
function Variacao7d({ v, s }: { v: number | null; s: number }) {
  const neutro = v === null || v === 0;
  return (
    <div
      style={{
        display: "flex",
        width: LARGURA_VAR * s,
        flexShrink: 0,
        justifyContent: "flex-end",
        fontFamily: "Barlow, CJK",
        fontSize: 16 * s,
        color: neutro ? rgba("#ffffff", 0.4) : v > 0 ? SOBE : CAI,
      }}
    >
      {neutro ? "–" : v > 0 ? `▲${v}` : `▼${-v}`}
    </div>
  );
}

/** Ícone grande do jogo como marca d'água no canto do painel. */
export function MarcaDagua({ jogo, tamanho, direita, topo }: { jogo: Jogo; tamanho: number; direita: number; topo: number }) {
  const icone = iconeJogoCartao(jogo.id);
  if (!icone) return null;
  // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
  return <img src={icone} width={tamanho} height={tamanho} alt="" style={{ position: "absolute", right: direita, top: topo, opacity: 0.09 }} />;
}

/** Lista "#3 Mosca_" de uma faixa, em `colunas` colunas lado a lado (de cima para baixo, depois para a direita). */
function Nomes({ nomes, jogo, s, largura, colunas = 1 }: { nomes: NomeLista[]; jogo: Jogo; s: number; largura: number; colunas?: number }) {
  if (!nomes.length) return null;
  const corPos = misturar(jogo.cor, "#ffffff", 0.45);
  const vao = 8 * s;
  const porColuna = Math.ceil(nomes.length / colunas);
  const grupos = Array.from({ length: colunas }, (_, i) => nomes.slice(i * porColuna, (i + 1) * porColuna)).filter((g) => g.length);
  const w = Math.floor((largura - vao * (colunas - 1)) / colunas);
  // "~#196" (posição estimada) é mais largo que "#196".
  const larguraPos = (jogo.posicaoMundialEstimada ? 48 : 38) * s;
  return (
    <div style={{ display: "flex", gap: vao, marginTop: 5 * s }}>
      {grupos.map((g, i) => (
        <div key={i} style={{ display: "flex", flexDirection: "column", gap: 1 * s, width: w }}>
          {g.map((n) => (
            <div key={`${n.mundial}-${n.nick}`} style={{ display: "flex", alignItems: "center", height: 22 * s, overflow: "hidden" }}>
              <div style={{ display: "flex", width: larguraPos, flexShrink: 0, fontFamily: "Barlow, CJK", fontSize: 19 * s, color: corPos, letterSpacing: 0.5 }}>{`${jogo.posicaoMundialEstimada ? "~" : ""}#${n.mundial}`}</div>
              <div style={{ display: "flex", marginRight: 5 * s, flexShrink: 0 }}>
                <AvatarCartao nome={n.nick} fotoUrl={n.fotoUrl} tamanho={Math.round(20 * s)} />
              </div>
              <div
                style={{
                  display: "block",
                  flex: 1,
                  // Mesmo tamanho para todos os nicks; o que não couber termina em "…".
                  fontSize: 17 * s,
                  fontWeight: 600,
                  color: "#ffffff",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {n.nick}
              </div>
              <Variacao7d v={n.var7} s={s} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** Aviso discreto de que a posição mundial do jogo é estimada (SC2). */
function Estimada({ s }: { s: number }) {
  return <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 11 * s, color: rgba("#ffffff", 0.55), letterSpacing: 1 }}>POSIÇÃO ESTIMADA</div>;
}

/** "TOP 10  2 / TOP 100  7 / TOP 500  69" empilhados, no lugar onde ficava o MELHOR BR. */
function Contagens({ m, jogo, s, largura, alinhar = "stretch" }: { m: MundialDoJogo; jogo: Jogo; s: number; largura: number; alinhar?: "stretch" | "flex-end" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: largura, marginTop: alinhar === "stretch" ? 8 * s : 0 }}>
      {jogo.posicaoMundialEstimada ? <Estimada s={s} /> : null}
      {contagens(m).map((c) => (
        <div key={c.ate} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 28 * s, gap: 10 * s }}>
          <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 17 * s, letterSpacing: 1.2 * s, color: CLARO }}>{`TOP ${c.ate}`}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 7 * s }}>
            <Numero total={c.total} tamanho={28 * s} jogo={jogo} />
            <BandeiraBR largura={Math.round(24 * s)} raio={Math.round(3 * s)} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Linha de um jogo (feed e stories): selo e contagens à esquerda, os melhores brasileiros em colunas à direita. */
function PainelLinha({ m, jogo, s, largura, fn, colunas }: { m: MundialDoJogo; jogo: Jogo; s: number; largura: number; fn: number; colunas: number }) {
  const pad = 22 * s;
  const lateral = 140 * s;
  const vao = 18 * s;
  const util = largura - 2 * pad - lateral - 2 * vao - 2 * s;
  return (
    <div style={{ ...estiloPainel(jogo, s), alignItems: "flex-start", padding: `${12 * s}px ${pad}px` }}>
      <MarcaDagua jogo={jogo} tamanho={220 * s} direita={-40 * s} topo={-20 * s} />
      <div style={{ display: "flex", flexDirection: "column", width: lateral, paddingTop: 2 * s }}>
        <SeloJogo jogo={jogo} s={s * 0.74} />
        <Contagens m={m} jogo={jogo} s={s} largura={lateral} />
      </div>
      {/* Separador entre a coluna do jogo e a lista, como no relatório do dia. */}
      <div style={{ display: "flex", width: 2 * s, alignSelf: "stretch", margin: `${4 * s}px ${vao}px`, borderRadius: 2, background: "rgba(255,255,255,0.16)", flexShrink: 0 }} />
      <div style={{ display: "flex", width: util }}>
        <Nomes nomes={melhores(m)} jogo={jogo} s={s * fn} largura={util} colunas={colunas} />
      </div>
    </div>
  );
}

/** Coluna de um jogo (horizontal): selo e contagens em cima, os melhores brasileiros embaixo. */
function PainelColuna({ m, jogo, s, largura, fn }: { m: MundialDoJogo; jogo: Jogo; s: number; largura: number; fn: number }) {
  const pad = 24 * s;
  return (
    <div style={{ ...estiloPainel(jogo, s), flexDirection: "column", width: largura, padding: `${18 * s}px ${pad}px` }}>
      <MarcaDagua jogo={jogo} tamanho={300 * s} direita={-70 * s} topo={-40 * s} />
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", paddingBottom: 10 * s, marginBottom: 6 * s, borderBottom: `${1.5 * s}px solid rgba(255,255,255,0.1)` }}>
        <SeloJogo jogo={jogo} s={s * 0.72} />
        <Contagens m={m} jogo={jogo} s={s * 0.9} largura={Math.min(160 * s, largura - 2 * pad - 136 * s)} alinhar="flex-end" />
      </div>
      <Nomes nomes={melhores(m)} jogo={jogo} s={s * fn} largura={largura - 2 * pad} />
    </div>
  );
}

/**
 * Painel de um jogo no stories: selo e nome, o melhor brasileiro no mundial e os três contadores
 * (top 10, 100 e 500) em número grande. A lista completa de nomes fica no feed e no 16:9.
 */
function PainelStories({ m, jogo, largura }: { m: MundialDoJogo; jogo: Jogo; largura: number }) {
  const melhor = melhores(m, 1)[0];
  const est = !!jogo.posicaoMundialEstimada;
  return (
    <div style={{ ...estiloPainel(jogo, 1.3), flexDirection: "column", width: largura, padding: "14px 26px 16px", gap: 6 }}>
      <MarcaDagua jogo={jogo} tamanho={260} direita={-50} topo={-30} />
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <SeloJogo jogo={jogo} s={0.95} />
        <div style={{ display: "flex", flex: 1, fontFamily: "Barlow, CJK", fontSize: 36, color: "#ffffff", lineHeight: 1 }}>{jogo.nome}</div>
        {melhor ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 28, color: "#ffffff", fontWeight: 600, maxWidth: 420 }}>
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 34, color: misturar(jogo.cor, "#ffffff", 0.5), flexShrink: 0 }}>{`${est ? "~" : ""}#${melhor.mundial}`}</div>
            <div style={{ display: "block", minWidth: 0, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{melhor.nick}</div>
          </div>
        ) : null}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end" }}>
        {contagens(m).map((c) => (
          <div key={c.ate} style={{ display: "flex", flex: 1, alignItems: "flex-end", gap: 12 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 26, letterSpacing: 1.5, color: CLARO }}>{`TOP ${c.ate}`}</div>
              <Numero total={c.total} tamanho={78} jogo={jogo} />
            </div>
            <div style={{ display: "flex", paddingBottom: 12 }}>
              <BandeiraBR largura={36} raio={4} />
            </div>
          </div>
        ))}
      </div>
      {est ? <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 20, letterSpacing: 1, color: rgba("#ffffff", 0.6) }}>POSIÇÃO ESTIMADA</div> : null}
    </div>
  );
}

const DISPOSICAO: Record<FormatoCartao, { s: number; sp: number; fn: number; colunas: number; px: number; padding: string; vao: number }> = {
  feed: { s: 1, sp: 1, fn: 1, colunas: 3, px: 60, padding: "46px 60px 32px", vao: 10 },
  stories: { s: 1.25, sp: 1.36, fn: 0.74, colunas: 3, px: 64, padding: `${STORIES_TOPO}px 64px ${STORIES_BASE}px`, vao: 18 },
  horizontal: { s: 1.1, sp: 1, fn: 1, colunas: 1, px: 80, padding: "56px 80px 44px", vao: 24 },
};

/** Gerador pseudoaleatório com semente fixa: as partículas saem sempre no mesmo lugar. */
function sorteio(semente: number) {
  let v = semente;
  return () => {
    v = (v * 1103515245 + 12345) % 2147483648;
    return v / 2147483648;
  };
}

/**
 * Fundo do cartão: base quase preta com brilho verde no topo, uma faixa de luz suave na cor de cada
 * jogo atrás do painel dele (em linhas no feed e no stories, em colunas no 16:9) e partículas douradas.
 */
export function FundoMundial({ formato, largura, altura, jogos }: { formato: FormatoCartao; largura: number; altura: number; jogos: Jogo[] }) {
  const box = { display: "flex", position: "absolute", left: 0, top: 0, width: largura, height: altura } as const;
  const horizontal = formato === "horizontal";
  // Área aproximada dos painéis, para as faixas ficarem atrás de cada jogo.
  const area = horizontal ? { de: 80, ate: largura - 80 } : formato === "stories" ? { de: STORIES_TOPO + 90, ate: altura - STORIES_BASE - 60 } : { de: altura * 0.16, ate: altura * 0.92 };
  const passo = (area.ate - area.de) / Math.max(1, jogos.length);
  const r = sorteio(42);
  const n = Math.round((largura * altura) / 19000);
  return (
    <div style={box}>
      <div style={{ ...box, background: "#05090a" }} />
      <div style={{ ...box, backgroundImage: `radial-gradient(ellipse ${largura * 0.85}px ${altura * 0.38}px at 50% 0%, rgba(31,163,90,.35) 0%, rgba(31,163,90,0) 100%)` }} />
      {jogos.map((j, i) =>
        horizontal ? (
          <div
            key={j.id}
            style={{ display: "flex", position: "absolute", top: 0, left: area.de + i * passo - passo * 0.25, width: passo * 1.5, height: altura, backgroundImage: `radial-gradient(ellipse ${passo * 0.55}px ${altura * 0.4}px at 50% ${i % 2 ? 70 : 45}%, ${rgba(j.cor, 0.22)} 0%, ${rgba(j.cor, 0)} 100%)` }}
          />
        ) : (
          <div
            key={j.id}
            style={{ display: "flex", position: "absolute", left: 0, top: area.de + i * passo - passo * 0.25, width: largura, height: passo * 1.5, backgroundImage: `radial-gradient(ellipse ${largura * 0.62}px ${passo * 0.55}px at ${i % 2 ? 85 : 15}% 50%, ${rgba(j.cor, 0.22)} 0%, ${rgba(j.cor, 0)} 100%)` }}
          />
        ),
      )}
      <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} style={{ position: "absolute", left: 0, top: 0 }}>
        {Array.from({ length: n }, (_, i) => {
          const x = r() * largura;
          const y = r() * altura;
          const t = r();
          return <circle key={i} cx={x} cy={y} r={1.5 + t * 4.5} fill="#ffd60a" opacity={0.12 + t * 0.45} />;
        })}
      </svg>
      <div style={{ ...box, height: 14 * (formato === "feed" ? 1 : formato === "stories" ? 1.25 : 1.1), background: GERAL.cor }} />
    </div>
  );
}

/** Cabeçalho padrão: [bandeira do Brasil] "TODOS OS JOGOS · BRASIL NO TOP MUNDIAL" e o dia da coleta à direita. */
function Cabecalho({ s, margem, data }: { s: number; margem: number; data: Date | null }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", marginBottom: margem }}>
      <Cabeca jogo={GERAL} s={s} rotulo="BRASIL NO TOP MUNDIAL" direita={data ? diaMes(data) : undefined} icone={<BandeiraBR largura={Math.round(58 * s)} raio={Math.round(5 * s)} />} />
    </div>
  );
}

export function elementoMundial(formato: FormatoCartao): ReactElement {
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const { com, data, fontes } = dadosMundial();
  // Feed com cinco jogos: título e vãos mais justos para os painéis caberem.
  const apertado = formato === "feed" && com.length > 4;
  const D = apertado ? { ...DISPOSICAO.feed, padding: "34px 60px 26px", vao: 6 } : DISPOSICAO[formato];
  const { s } = D;
  const util = dim.largura - 2 * D.px;
  const horizontal = formato === "horizontal";
  const larguraColuna = Math.floor((util - D.vao * (com.length - 1)) / Math.max(1, com.length));
  return (
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodape(fontes, data, true)}>
      <FundoMundial formato={formato} largura={dim.largura} altura={dim.altura} jogos={com.map(({ jogo }) => jogo)} />
      <Cabecalho s={s} margem={(formato === "stories" ? 28 : 24) * s} data={data} />
      {com.length ? (
        <div style={{ display: "flex", flexDirection: horizontal ? "row" : "column", flex: 1, gap: D.vao, justifyContent: horizontal ? "flex-start" : "center", alignItems: horizontal ? "stretch" : "stretch" }}>
          {com.map(({ m, jogo }) =>
            horizontal ? (
              <PainelColuna key={jogo.id} m={m} jogo={jogo} s={D.sp} largura={larguraColuna} fn={D.fn} />
            ) : formato === "stories" ? (
              <PainelStories key={jogo.id} m={m} jogo={jogo} largura={util} />
            ) : (
              <PainelLinha key={jogo.id} m={m} jogo={jogo} s={D.sp} largura={util} fn={D.fn} colunas={D.colunas} />
            ),
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flex: 1, alignItems: "center", fontFamily: "Barlow, CJK", fontSize: 80 * s }}>Sem dados ainda</div>
      )}
    </Moldura>
  );
}

export function legendaMundial(): string {
  const { com, sem, data, fontes } = dadosMundial();
  if (!com.length) return "";
  const linhas = com.map(({ m, jogo }) => {
    const contagem = contagens(m).map((f) => `${f.total} no top ${f.ate}`).join(", ");
    const pre = jogo.posicaoMundialEstimada ? "~" : "";
    const nomes = melhores(m);
    const lista = nomes.length ? ` ${nomes.length > 1 ? `Os ${nomes.length} melhores` : "O melhor"}: ${nomes.map((n) => `${n.nick} ${pre}#${n.mundial}`).join(", ")}.` : "";
    return `${jogo.sigla}: ${contagem}.${lista}`;
  });
  const partes = [`Brasil no top mundial${data ? ` (${diaMes(data)})` : ""}: quantos brasileiros estão no top 10, 100 e 500 do ranking mundial, e os melhores de cada jogo.`, ...linhas];
  const nota = notaFora(sem);
  if (nota) partes.push(nota);
  const estimados = com.filter(({ jogo }) => jogo.posicaoMundialEstimada).map(({ jogo }) => jogo.sigla);
  if (estimados.length) partes.push(`${estimados.join(", ")}: posição estimada pelo MMR no ladder mundial do SC2Pulse.`);
  partes.push(`${rodape(fontes, data)}.`);
  return partes.join("\n");
}
