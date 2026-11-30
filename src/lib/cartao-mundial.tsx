// Cartão "Brasil no mundial": quantos brasileiros estão no top 10, 100 e 500 do ranking
// mundial de cada jogo, com os mesmos números da página Mundial (lib/mundial.ts), e quem são: todos do
// top 10 e do top 100 (até 10) e os 5 melhores do top 500, pela posição mundial. Jogo sem posição
// mundial nos dados fica de fora, com a nota da página. No SC2 a posição é estimada pelo MMR no
// SC2Pulse: o painel dele leva "POSIÇÃO ESTIMADA" e as posições saem como "~#145". Desenhado pelo ImageResponse
// (Satori): só flexbox e estilos inline. Sai em stories 9:16, feed 1:1 e horizontal 16:9.

import type { ReactElement } from "react";
import { AMARELO, AvatarCartao, BandeiraBR, CAI, CLARO, SOBE, LogoMarca, Moldura, nickDoCartao, chaveFundo, prepararCamada, rgba, svgFundoJogo } from "./cartoes";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { GERAL } from "./cartoes-variacao";
import { misturar } from "./carta";
import { fonteDoJogo } from "./dados";
import { diaMes } from "./formato";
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

function rodape(fontes: string[], data: Date | null) {
  return fontes.length ? `Dados: ${fontes.join(", ")}${data ? ` · ${diaMes(data)}` : ""}` : "";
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
        fontFamily: "Barlow",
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

/** Faixas do cartão e máximo de nomes em cada: até 10 no top 10 e no top 100, até 5 no top 500 (os melhores pela posição mundial). O top 1000 fica de fora. */
const NOMES_POR_FAIXA: Record<number, number> = { 10: 10, 100: 10, 500: 5 };

interface Faixa {
  ate: number;
  total: number;
  /** Brasileiros que entram nesta faixa e não na anterior (top 100 = do 11º ao 100º), pela posição mundial. */
  nomes: { nick: string; mundial: number; fotoUrl: string | null; var7: number | null }[];
}

/** Feed com cinco jogos: menos nomes por faixa para os cinco painéis caberem no quadrado (a legenda traz todos). */
const NOMES_POR_FAIXA_APERTADO: Record<number, number> = { 10: 3, 100: 6, 500: 3 };

/** As quatro faixas do jogo, com os nomes de cada uma sem repetir os da faixa anterior. */
function faixasComNomes(m: MundialDoJogo, limites: Record<number, number> = NOMES_POR_FAIXA): Faixa[] {
  return m.faixas.filter((f) => f.ate in NOMES_POR_FAIXA).map((f, i) => {
    const de = i === 0 ? 0 : m.faixas[i - 1].ate;
    const nomes = m.linhas
      .filter((x) => x.mundial > de && x.mundial <= f.ate)
      .slice(0, limites[f.ate] ?? 0)
      .map((x) => ({ nick: nickDoCartao(x.linha.nick), mundial: x.mundial, fotoUrl: x.linha.fotoUrl, var7: x.variacao7d }));
    return { ate: f.ate, total: f.total, nomes };
  });
}

/** Tamanho de fonte para o nick caber na largura (Inter semibold, ~0,57 em por letra). */
function caberNick(texto: string, largura: number, base: number) {
  return Math.max(base * 0.72, Math.min(base, Math.floor(largura / (texto.length * 0.57))));
}

function Numero({ total, tamanho, jogo }: { total: number; tamanho: number; jogo: Jogo }) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Barlow",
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
        fontFamily: "Barlow",
        fontSize: 16 * s,
        color: neutro ? rgba("#ffffff", 0.4) : v > 0 ? SOBE : CAI,
      }}
    >
      {neutro ? "–" : v > 0 ? `▲${v}` : `▼${-v}`}
    </div>
  );
}

/** Barra da faixa: a fração dela ocupada por brasileiros (7 de 500 = 1,4%), com um mínimo visível quando há alguém. */
function BarraFaixa({ total, ate, jogo, s }: { total: number; ate: number; jogo: Jogo; s: number }) {
  const pct = total > 0 ? Math.max(3, Math.round((total / ate) * 1000) / 10) : 0;
  return (
    <div style={{ display: "flex", width: "100%", height: 6 * s, borderRadius: 9, background: "rgba(255,255,255,.1)", marginTop: 4 * s }}>
      <div style={{ display: "flex", width: `${pct}%`, height: 6 * s, borderRadius: 9, background: jogo.cor, boxShadow: `0 0 ${8 * s}px ${jogo.cor}` }} />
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
function Nomes({ nomes, jogo, s, largura, colunas = 1 }: { nomes: Faixa["nomes"]; jogo: Jogo; s: number; largura: number; colunas?: number }) {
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
              <div style={{ display: "flex", width: larguraPos, flexShrink: 0, fontFamily: "Barlow", fontSize: 19 * s, color: corPos, letterSpacing: 0.5 }}>{`${jogo.posicaoMundialEstimada ? "~" : ""}#${n.mundial}`}</div>
              <div style={{ display: "flex", marginRight: 5 * s, flexShrink: 0 }}>
                <AvatarCartao nome={n.nick} fotoUrl={n.fotoUrl} tamanho={Math.round(20 * s)} />
              </div>
              <div
                style={{
                  display: "block",
                  flex: 1,
                  fontSize: caberNick(n.nick, w - larguraPos - 25 * s - LARGURA_VAR * s, 17 * s),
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
  return <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 11 * s, color: rgba("#ffffff", 0.55), letterSpacing: 1 }}>POSIÇÃO ESTIMADA</div>;
}

/** O brasileiro mais bem colocado no mundo neste jogo: "MELHOR BR", a posição grande e o nick. */
function MelhorBr({ m, jogo, s, largura }: { m: MundialDoJogo; jogo: Jogo; s: number; largura: number }) {
  const x = m.linhas[0];
  if (!x) return null;
  const nick = nickDoCartao(x.linha.nick);
  return (
    <div style={{ display: "flex", flexDirection: "column", marginTop: 10 * s }}>
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 14 * s, color: AMARELO, letterSpacing: 1 }}>MELHOR BR</div>
      {jogo.posicaoMundialEstimada ? <Estimada s={s} /> : null}
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 40 * s, lineHeight: 1, color: misturar(jogo.cor, "#ffffff", 0.45) }}>{`${jogo.posicaoMundialEstimada ? "~" : ""}#${x.mundial}`}</div>
      <div style={{ display: "block", width: largura, fontSize: caberNick(nick, largura, 17 * s), fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{nick}</div>
    </div>
  );
}

/** Linha de um jogo (feed e stories): selo à esquerda e as faixas em colunas, com os nomes embaixo. */
function PainelLinha({
  m,
  jogo,
  s,
  numero,
  largura,
  fn,
  colunas,
  limites,
}: {
  m: MundialDoJogo;
  jogo: Jogo;
  s: number;
  numero: number;
  largura: number;
  fn: number;
  /** Colunas de nomes em cada faixa (a faixa ganha largura na mesma proporção). */
  colunas: Record<number, number>;
  /** Máximo de nomes por faixa. */
  limites?: Record<number, number>;
}) {
  const faixas = faixasComNomes(m, limites);
  const pad = 22 * s;
  const lateral = 104 * s;
  const vao = 14 * s;
  const unidades = faixas.reduce((a, f) => a + (colunas[f.ate] ?? 1), 0);
  const unidade = (largura - 2 * pad - lateral - vao * faixas.length) / Math.max(1, unidades);
  return (
    <div style={{ ...estiloPainel(jogo, s), alignItems: "flex-start", padding: `${12 * s}px ${pad}px` }}>
      <MarcaDagua jogo={jogo} tamanho={220 * s} direita={-40 * s} topo={-20 * s} />
      <div style={{ display: "flex", flexDirection: "column", width: lateral, paddingTop: 2 * s }}>
        <SeloJogo jogo={jogo} s={s * 0.74} />
        <MelhorBr m={m} jogo={jogo} s={s} largura={lateral} />
      </div>
      {faixas.map((f) => {
        const c = colunas[f.ate] ?? 1;
        const w = Math.floor(unidade * c);
        return (
          <div key={f.ate} style={{ display: "flex", flexDirection: "column", width: w, marginLeft: vao }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 * s }}>
              <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 20 * s, letterSpacing: 1.5 * s, color: CLARO }}>{`TOP ${f.ate}`}</div>
              <Numero total={f.total} tamanho={numero} jogo={jogo} />
            </div>
            <BarraFaixa total={f.total} ate={f.ate} jogo={jogo} s={s} />
            <Nomes nomes={f.nomes} jogo={jogo} s={s * fn} largura={w} colunas={c} />
          </div>
        );
      })}
    </div>
  );
}

/** No 16:9, o melhor BR fica à direita do selo, alinhado à direita. */
function MelhorColuna({ m, jogo, s, largura }: { m: MundialDoJogo; jogo: Jogo; s: number; largura: number }) {
  const x = m.linhas[0];
  if (!x) return null;
  const nick = nickDoCartao(x.linha.nick);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", maxWidth: largura }}>
      <div style={{ display: "flex", gap: 8 * s, alignItems: "baseline" }}>
        {jogo.posicaoMundialEstimada ? <Estimada s={s} /> : null}
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 15 * s, color: AMARELO, letterSpacing: 1 }}>MELHOR BR</div>
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6 * s }}>
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 30 * s, lineHeight: 1, color: misturar(jogo.cor, "#ffffff", 0.45) }}>{`${jogo.posicaoMundialEstimada ? "~" : ""}#${x.mundial}`}</div>
        <div style={{ display: "flex", fontSize: caberNick(nick, largura - 60 * s, 18 * s), fontWeight: 700 }}>{nick}</div>
      </div>
    </div>
  );
}

/** Coluna de um jogo (horizontal): selo em cima e as quatro faixas empilhadas, com os nomes embaixo. */
function PainelColuna({ m, jogo, s, numero, largura, fn }: { m: MundialDoJogo; jogo: Jogo; s: number; numero: number; largura: number; fn: number }) {
  const faixas = faixasComNomes(m);
  const pad = 24 * s;
  return (
    <div style={{ ...estiloPainel(jogo, s), flexDirection: "column", width: largura, padding: `${18 * s}px ${pad}px` }}>
      <MarcaDagua jogo={jogo} tamanho={300 * s} direita={-70 * s} topo={-40 * s} />
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 6 * s }}>
        <SeloJogo jogo={jogo} s={s * 0.9} />
        <MelhorColuna m={m} jogo={jogo} s={s} largura={largura - 2 * pad - 170 * s} />
      </div>
      {faixas.map((f) => (
        <div key={f.ate} style={{ display: "flex", flexDirection: "column", borderTop: `${1.5 * s}px solid rgba(255,255,255,0.1)`, padding: `${8 * s}px 0 ${6 * s}px` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 24 * s, letterSpacing: 2 * s, color: CLARO }}>{`TOP ${f.ate}`}</div>
            <Numero total={f.total} tamanho={numero} jogo={jogo} />
          </div>
          <BarraFaixa total={f.total} ate={f.ate} jogo={jogo} s={s} />
          <Nomes nomes={f.nomes} jogo={jogo} s={s * fn} largura={largura - 2 * pad} />
        </div>
      ))}
    </div>
  );
}

const DISPOSICAO: Record<FormatoCartao, { s: number; sp: number; fn: number; colunas: Record<number, number>; px: number; padding: string; titulo: number; numero: number; vao: number }> = {
  feed: { s: 1, sp: 1, fn: 1, colunas: { 10: 1, 100: 2, 500: 1 }, px: 60, padding: "46px 60px 32px", titulo: 60, numero: 38, vao: 10 },
  stories: { s: 1.25, sp: 1.36, fn: 0.74, colunas: { 10: 1, 100: 1, 500: 1 }, px: 64, padding: "130px 64px 110px", titulo: 112, numero: 50, vao: 20 },
  horizontal: { s: 1.1, sp: 1, fn: 1, colunas: {}, px: 80, padding: "56px 80px 44px", titulo: 80, numero: 44, vao: 24 },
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
  const area = horizontal ? { de: 80, ate: largura - 80 } : formato === "stories" ? { de: altura * 0.3, ate: altura * 0.83 } : { de: altura * 0.16, ate: altura * 0.92 };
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

/** Cabeçalho: chevron do site e "TOP BR · [bandeira do Brasil] NO TOP MUNDIAL". */
function Cabecalho({ s, margem }: { s: number; margem: number }) {
  const texto = { display: "flex", fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 } as const;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 * s, marginBottom: margem }}>
      <LogoMarca tamanho={44 * s} />
      <div style={texto}>TOP BR ·</div>
      <BandeiraBR largura={Math.round(46 * s)} raio={Math.round(4 * s)} />
      <div style={texto}>NO TOP MUNDIAL</div>
    </div>
  );
}

export function elementoMundial(formato: FormatoCartao): ReactElement {
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const { com } = dadosMundial();
  // Feed com cinco jogos: título e vãos mais justos para os painéis caberem.
  const apertado = formato === "feed" && com.length > 4;
  const D = apertado ? { ...DISPOSICAO.feed, padding: "34px 60px 26px", vao: 6 } : DISPOSICAO[formato];
  const { s } = D;
  const util = dim.largura - 2 * D.px;
  const horizontal = formato === "horizontal";
  const larguraColuna = Math.floor((util - D.vao * (com.length - 1)) / Math.max(1, com.length));
  return (
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita="">
      <FundoMundial formato={formato} largura={dim.largura} altura={dim.altura} jogos={com.map(({ jogo }) => jogo)} />
      <Cabecalho s={s} margem={(formato === "stories" ? 40 : 24) * s} />
      {com.length ? (
        <div style={{ display: "flex", flexDirection: horizontal ? "row" : "column", flex: 1, gap: D.vao, justifyContent: horizontal ? "flex-start" : "center", alignItems: horizontal ? "stretch" : "stretch" }}>
          {com.map(({ m, jogo }) =>
            horizontal ? (
              <PainelColuna key={jogo.id} m={m} jogo={jogo} s={D.sp} numero={D.numero} largura={larguraColuna} fn={D.fn} />
            ) : (
              <PainelLinha
                key={jogo.id}
                m={m}
                jogo={jogo}
                s={D.sp}
                numero={D.numero}
                largura={util}
                fn={D.fn}
                colunas={D.colunas}
                limites={apertado ? NOMES_POR_FAIXA_APERTADO : undefined}
              />
            ),
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flex: 1, alignItems: "center", fontFamily: "Barlow", fontSize: 80 * s }}>Sem dados ainda</div>
      )}
    </Moldura>
  );
}

export function legendaMundial(): string {
  const { com, sem, data, fontes } = dadosMundial();
  if (!com.length) return "";
  const linhas = com.map(({ m, jogo }) => {
    const faixas = faixasComNomes(m);
    const contagem = faixas.map((f) => `${f.total} no top ${f.ate}`).join(", ");
    const nomes = faixas
      .filter((f) => f.nomes.length)
      .map((f) => {
        const i = faixas.indexOf(f);
        const naFaixa = f.total - (i > 0 ? faixas[i - 1].total : 0);
        const pre = jogo.posicaoMundialEstimada ? "~" : "";
        return `Top ${f.ate}${f.nomes.length < naFaixa ? ` (os ${f.nomes.length} melhores)` : ""}: ${f.nomes.map((n) => `${n.nick} ${pre}#${n.mundial}`).join(", ")}`;
      })
      .join("; ");
    return `${jogo.sigla}: ${contagem}.${nomes ? ` ${nomes}.` : ""}`;
  });
  const partes = [`Brasil no top mundial${data ? ` (${diaMes(data)})` : ""}: quantos brasileiros estão no top 10, 100 e 500 do ranking mundial, e quem são.`, ...linhas];
  const nota = notaFora(sem);
  if (nota) partes.push(nota);
  const estimados = com.filter(({ jogo }) => jogo.posicaoMundialEstimada).map(({ jogo }) => jogo.sigla);
  if (estimados.length) partes.push(`${estimados.join(", ")}: posição estimada pelo MMR no ladder mundial do SC2Pulse.`);
  partes.push(`${rodape(fontes, data)}.`);
  return partes.join("\n");
}
