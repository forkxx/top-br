// Cartões para redes sociais: stories 9:16, feed 1:1, horizontal 16:9 e
// thumbnail do YouTube, mais o cartão quadrado de destaque do jogador.
// O JSX daqui é desenhado pelo ImageResponse (Satori), que só entende flexbox
// e estilos inline, por isso não usa as classes do site.

import type { ReactNode } from "react";
import { corDaFaccao } from "./faccoes";
import { comSinal, corDoAvatar, diaMes, iniciais } from "./formato";
import { buscarJogo, infoPeriodo } from "./jogos";
import { MARCA } from "./marca";
import { dataDaColeta, destaquesDoRanking, rankingDoJogo, serieDaConta } from "./ranking";
import type { Jogo, JogoId, LinhaRanking, Periodo } from "./tipos";

export type ModeloCartao = "top10" | "subiu" | "caiu" | "lider" | "jogador";
export type ModeloRanking = Exclude<ModeloCartao, "jogador">;
export type FormatoCartao = "stories" | "feed" | "horizontal" | "youtube";

export const MODELOS: { id: ModeloCartao; rotulo: string }[] = [
  { id: "top10", rotulo: "Top 10" },
  { id: "subiu", rotulo: "Quem subiu" },
  { id: "caiu", rotulo: "Quem caiu" },
  { id: "lider", rotulo: "Líder do Brasil" },
  { id: "jogador", rotulo: "Destaque do jogador" },
];

/** Modelos de ranking, que saem nos quatro formatos. O do jogador sai só no feed. */
export const MODELOS_RANKING = MODELOS.filter((m): m is { id: ModeloRanking; rotulo: string } => m.id !== "jogador");

export const FORMATOS: { id: FormatoCartao; rotulo: string; medida: string; largura: number; altura: number }[] = [
  { id: "stories", rotulo: "Stories 9:16", medida: "1080×1920", largura: 1080, altura: 1920 },
  { id: "feed", rotulo: "Feed 1:1", medida: "1080×1080", largura: 1080, altura: 1080 },
  { id: "horizontal", rotulo: "Horizontal 16:9", medida: "1920×1080", largura: 1920, altura: 1080 },
  { id: "youtube", rotulo: "Thumbnail do YouTube", medida: "1280×720", largura: 1280, altura: 720 },
];

export function ehModelo(m: string): m is ModeloCartao {
  return MODELOS.some((x) => x.id === m);
}

export function ehModeloRanking(m: string): m is ModeloRanking {
  return MODELOS_RANKING.some((x) => x.id === m);
}

export function ehFormato(f: string): f is FormatoCartao {
  return FORMATOS.some((x) => x.id === f);
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function urlCartao(jogo: JogoId, periodo: Periodo, modelo: ModeloCartao, formato: FormatoCartao) {
  return `${BASE}/cartoes/imagem/${jogo}/${periodo}/${modelo}/${formato}.png`;
}

export function urlCartaoJogador(jogo: JogoId, periodo: Periodo, slug: string) {
  return `${BASE}/cartoes/jogador/${jogo}/${periodo}/${slug}.png`;
}

const VERDE = "#0b4a2b";
const ESCURO = "#06140c";
const AMARELO = "#ffd60a";
const SOBE = "#5dfc9a";
const CAI = "#ff8a97";
const CLARO = "#cfe8d9";

function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** Tamanho de fonte que faz o nick caber em `largura` (Barlow Condensed ≈ 0,5 em por letra). */
function caber(texto: string, largura: number, base: number) {
  return Math.min(base, Math.floor(largura / (texto.length * 0.5)));
}

function Triangulo({ tamanho, cor, paraBaixo }: { tamanho: number; cor: string; paraBaixo?: boolean }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 10 10">
      <path d={paraBaixo ? "M0.5 1.5 L9.5 1.5 L5 9 Z" : "M5 1 L9.5 8.5 L0.5 8.5 Z"} fill={cor} />
    </svg>
  );
}

/** Avatar do cartão: foto quando houver, senão as iniciais. */
function AvatarCartao({ nome, fotoUrl, tamanho, uf }: { nome: string; fotoUrl: string | null; tamanho: number; uf?: string }) {
  return (
    <div style={{ display: "flex", position: "relative", width: tamanho, height: tamanho, flexShrink: 0 }}>
      {fotoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo ImageResponse
        <img src={fotoUrl} width={tamanho} height={tamanho} alt="" style={{ borderRadius: tamanho, objectFit: "cover" }} />
      ) : (
        <div
          style={{
            display: "flex",
            width: tamanho,
            height: tamanho,
            borderRadius: tamanho,
            background: corDoAvatar(nome),
            color: "#0b120e",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "Barlow",
            fontSize: tamanho * 0.44,
          }}
        >
          {iniciais(nome)}
        </div>
      )}
      {uf ? (
        <div
          style={{
            display: "flex",
            position: "absolute",
            right: -tamanho * 0.08,
            bottom: -tamanho * 0.04,
            background: ESCURO,
            color: "#fff",
            border: `${Math.max(2, tamanho * 0.025)}px solid ${AMARELO}`,
            borderRadius: 999,
            fontFamily: "Inter",
            fontWeight: 700,
            fontSize: tamanho * 0.2,
            padding: `${tamanho * 0.02}px ${tamanho * 0.08}px`,
          }}
        >
          {uf}
        </div>
      ) : null}
    </div>
  );
}

function SeloFaccaoCartao({ jogoId, faccao, tamanho }: { jogoId: JogoId; faccao: string; tamanho: number }) {
  const cor = corDaFaccao(jogoId, faccao);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: tamanho * 0.4,
        fontSize: tamanho,
        color: "#fff",
        background: rgba(cor, 0.28),
        border: `2px solid ${cor}`,
        borderRadius: 999,
        padding: `${tamanho * 0.18}px ${tamanho * 0.6}px`,
      }}
    >
      <div style={{ display: "flex", width: tamanho * 0.55, height: tamanho * 0.55, borderRadius: 99, background: cor }} />
      {faccao}
    </div>
  );
}

function Seta({ linha, tamanho }: { linha: LinhaRanking; tamanho: number }) {
  if (linha.novo) {
    return (
      <div
        style={{
          display: "flex",
          background: "#86a3ff",
          color: "#0b120e",
          fontFamily: "Inter",
          fontWeight: 700,
          fontSize: tamanho * 0.6,
          borderRadius: 6,
          padding: `2px ${tamanho * 0.25}px`,
        }}
      >
        NOVO
      </div>
    );
  }
  const d = linha.variacaoPosicao;
  if (d === 0) return <div style={{ display: "flex", color: CLARO, fontSize: tamanho }}>–</div>;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6, color: d > 0 ? SOBE : CAI, fontSize: tamanho, fontWeight: 700 }}>
      <Triangulo tamanho={tamanho * 0.7} cor={d > 0 ? SOBE : CAI} paraBaixo={d < 0} />
      {Math.abs(d)}
    </div>
  );
}

function MiniGrafico({ pontos, largura, altura, cor, area }: { pontos: number[]; largura: number; altura: number; cor: string; area?: boolean }) {
  if (pontos.length < 2) return <div style={{ display: "flex", width: largura, height: altura }} />;
  const lo = Math.min(...pontos);
  const hi = Math.max(...pontos);
  const faixa = hi - lo || 1;
  const p = Math.max(3, altura * 0.08);
  const X = (i: number) => p + (i / (pontos.length - 1)) * (largura - 2 * p);
  const Y = (v: number) => p + (1 - (v - lo) / faixa) * (altura - 2 * p);
  const d = pontos.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join(" ");
  const fundo = `${d} L${X(pontos.length - 1).toFixed(1)} ${altura} L${X(0).toFixed(1)} ${altura} Z`;
  const ultimo = pontos[pontos.length - 1];
  return (
    <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`}>
      {area ? <path d={fundo} fill={rgba(cor, 0.18)} /> : null}
      <path d={d} fill="none" stroke={cor} strokeWidth={Math.max(2.5, altura * 0.03)} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={X(pontos.length - 1)} cy={Y(ultimo)} r={Math.max(3, altura * 0.045)} fill={cor} />
    </svg>
  );
}

function ListaCurta({
  linhas,
  s,
  periodo,
  largura,
  grafico = true,
}: {
  linhas: LinhaRanking[];
  s: number;
  periodo: Periodo;
  largura: number;
  grafico?: boolean;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 * s, width: largura }}>
      {linhas.map((l) => {
        const serie = serieDaConta(l.conta.id, l.conta.jogoId, periodo, 24);
        const subiu = serie.length > 1 && serie[serie.length - 1] >= serie[0];
        return (
          <div key={l.conta.id} style={{ display: "flex", alignItems: "center", gap: 16 * s, fontSize: 32 * s, width: largura }}>
            <div style={{ display: "flex", width: 52 * s, fontFamily: "Barlow", fontSize: 46 * s, color: AMARELO }}>
              {l.atual.posicaoBR}
            </div>
            <AvatarCartao nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={48 * s} />
            <div style={{ display: "flex", flexGrow: 1, flexShrink: 1, flexBasis: 0, fontWeight: 500, overflow: "hidden" }}>
              {l.conta.nickNoJogo}
            </div>
            {grafico ? <MiniGrafico pontos={serie} largura={96 * s} altura={34 * s} cor={subiu ? SOBE : CAI} /> : null}
            <div style={{ display: "flex", width: 96 * s, justifyContent: "flex-end", fontFamily: "Barlow", fontSize: 42 * s }}>
              {l.atual.elo}
            </div>
            <div style={{ display: "flex", width: 78 * s, justifyContent: "flex-end" }}>
              <Seta linha={l} tamanho={30 * s} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Destaque({
  largura,
  vazio,
  linha,
  valor,
  sobe,
  periodo,
  s,
}: {
  largura: number;
  vazio: string;
  linha: LinhaRanking | null;
  valor: number;
  sobe: boolean;
  periodo: string;
  s: number;
}) {
  if (!linha) {
    return <div style={{ display: "flex", fontSize: 44 * s, color: CLARO }}>{vazio}</div>;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28 * s }}>
        <AvatarCartao nome={linha.conta.nickNoJogo} fotoUrl={linha.jogador.fotoUrl} uf={linha.jogador.uf} tamanho={120 * s} />
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: caber(linha.conta.nickNoJogo, largura - 150 * s, 100 * s), lineHeight: 1 }}>
          {linha.conta.nickNoJogo}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 20 * s, marginTop: 22 * s, color: sobe ? SOBE : CAI }}>
        <Triangulo tamanho={104 * s} cor={sobe ? SOBE : CAI} paraBaixo={!sobe} />
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 190 * s, lineHeight: 1 }}>{Math.abs(valor)}</div>
        <div style={{ display: "flex", fontSize: 38 * s, color: "#fff", maxWidth: 340 * s }}>{`posições ${periodo}`}</div>
      </div>
      <div style={{ display: "flex", fontSize: 34 * s, marginTop: 18 * s, color: CLARO, width: largura }}>
        {`Agora #${linha.atual.posicaoBR} do Brasil com ${linha.atual.elo} de ELO (${comSinal(linha.variacaoElo)})`}
      </div>
    </div>
  );
}

function Lider({ l, s, texto, largura }: { l: LinhaRanking; s: number; texto: string; largura: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 32 * s }}>
      <AvatarCartao nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} uf={l.jogador.uf} tamanho={170 * s} />
      <div style={{ display: "flex", flexDirection: "column", width: largura - 202 * s }}>
        <div
          style={{
            display: "flex",
            fontFamily: "Barlow",
            fontSize: caber(l.conta.nickNoJogo, largura - 202 * s, 120 * s),
            lineHeight: 1,
            color: AMARELO,
          }}
        >
          {l.conta.nickNoJogo}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18 * s, fontSize: 38 * s, marginTop: 14 * s }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 64 * s }}>{`${l.atual.elo}`}</div>
          <div style={{ display: "flex" }}>de ELO</div>
          <SeloFaccaoCartao jogoId={l.conta.jogoId} faccao={l.conta.faccaoPrincipal} tamanho={26 * s} />
        </div>
        <div style={{ display: "flex", fontSize: 30 * s, marginTop: 10 * s, color: CLARO }}>{texto}</div>
      </div>
    </div>
  );
}

function ChipJogo({ jogo, s }: { jogo: Jogo; s: number }) {
  return (
    <div
      style={{
        display: "flex",
        background: jogo.cor,
        color: jogo.corTexto,
        fontFamily: "Barlow",
        fontSize: 32 * s,
        borderRadius: 10 * s,
        padding: `${4 * s}px ${14 * s}px`,
      }}
    >
      {jogo.sigla}
    </div>
  );
}

function Moldura({
  jogo,
  largura,
  altura,
  padding,
  s,
  children,
  rodapeDireita,
}: {
  jogo: Jogo;
  largura: number;
  altura: number;
  padding: string;
  s: number;
  children: ReactNode;
  rodapeDireita: string;
}) {
  return (
    <div
      style={{
        width: largura,
        height: altura,
        display: "flex",
        flexDirection: "column",
        padding,
        background: `linear-gradient(155deg, ${VERDE} 0%, ${ESCURO} 55%, ${rgba(jogo.cor, 0.9)} 150%)`,
        color: "#fff",
        fontFamily: "Inter",
        position: "relative",
      }}
    >
      <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: largura, height: 14 * s, background: jogo.cor }} />
      {children}
      <div
        style={{
          display: "flex",
          flexDirection: altura > largura * 1.2 ? "column" : "row",
          justifyContent: "space-between",
          alignItems: altura > largura * 1.2 ? "flex-start" : "center",
          gap: 10 * s,
          fontSize: 22 * s,
          color: CLARO,
          borderTop: "2px solid rgba(255,255,255,.22)",
          paddingTop: 16 * s,
          marginTop: 20 * s,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 * s }}>
          <div
            style={{
              display: "flex",
              width: 36 * s,
              height: 36 * s,
              borderRadius: 8 * s,
              background: AMARELO,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Triangulo tamanho={22 * s} cor={VERDE} />
          </div>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 32 * s, color: "#fff" }}>
            {`${MARCA.site.toUpperCase()} · ${MARCA.assinatura.toUpperCase()}`}
          </div>
        </div>
        <div style={{ display: "flex" }}>{rodapeDireita}</div>
      </div>
    </div>
  );
}

function Cabeca({ jogo, s, direita }: { jogo: Jogo; s: number; direita?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 * s }}>
      <ChipJogo jogo={jogo} s={s} />
      <div style={{ display: "flex", flex: 1, fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 }}>
        {`${jogo.nome.toUpperCase()} · RANKING BR`}
      </div>
      {direita ? <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 30 * s, color: CLARO }}>{direita}</div> : null}
    </div>
  );
}

function rodapeTexto(jogo: Jogo) {
  return `Fonte: ${jogo.fonte} (prevista) · ${diaMes(dataDaColeta(jogo.id))} · dados fictícios`;
}

interface Disposicao {
  paisagem: boolean;
  /** Escala do texto da moldura. */
  s: number;
  /** Escala das listas e do destaque. */
  sl: number;
  padding: string;
  /** Margem lateral, em px (a mesma do padding). */
  px: number;
  tamanhoTitulo: number;
  /** Quantas linhas cabem na lista do top. */
  nTop: number;
  /** Quantas linhas extras nos cartões de quem subiu ou caiu. */
  nOutros: number;
  /** Fração da largura útil para a lista, no formato horizontal. */
  fracaoLista: number;
  /** Mostra o mini gráfico nas linhas da lista. */
  grafico: boolean;
}

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  feed: { paisagem: false, s: 1, sl: 0.9, padding: "62px 72px 48px", px: 72, tamanhoTitulo: 84, nTop: 10, nOutros: 2, fracaoLista: 1, grafico: true },
  stories: { paisagem: false, s: 1.25, sl: 1.3, padding: "130px 80px 110px", px: 80, tamanhoTitulo: 124, nTop: 10, nOutros: 4, fracaoLista: 1, grafico: true },
  horizontal: { paisagem: true, s: 1.1, sl: 1.02, padding: "72px 96px 56px", px: 96, tamanhoTitulo: 150, nTop: 10, nOutros: 5, fracaoLista: 0.56, grafico: true },
  youtube: { paisagem: true, s: 0.8, sl: 1.05, padding: "46px 60px 36px", px: 60, tamanhoTitulo: 100, nTop: 5, nOutros: 3, fracaoLista: 0.54, grafico: false },
};

/** Elemento do cartão de ranking para o ImageResponse. */
export function elementoCartao({
  jogoId,
  periodo,
  formato,
  modelo,
}: {
  jogoId: JogoId;
  periodo: Periodo;
  formato: FormatoCartao;
  modelo: ModeloRanking;
}) {
  const jogo = buscarJogo(jogoId)!;
  const linhas = rankingDoJogo(jogoId, periodo);
  const destaques = destaquesDoRanking(linhas);
  const info = infoPeriodo(periodo);
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s, sl } = D;

  const util = dim.largura - 2 * D.px;
  const larguraLista = D.paisagem ? Math.floor((util - 60 * s) * D.fracaoLista) : util;
  const larguraHeroi = D.paisagem ? util - 60 * s - larguraLista : util;
  let titulo = "";
  let heroi: ReactNode = null;
  let lista: { rotulo?: string; linhas: LinhaRanking[] } | null = null;

  if (modelo === "top10") {
    titulo = `Top ${D.nTop} BR ${info.curto}`;
    if (D.paisagem) {
      const l = destaques.lider;
      heroi = <Lider l={l} s={sl * 0.7} largura={larguraHeroi} texto={`Nº 1 do Brasil · #${l.atual.posicaoMundial} no mundo`} />;
    }
    lista = { linhas: linhas.slice(0, D.nTop) };
  } else if (modelo === "subiu" || modelo === "caiu") {
    const sobe = modelo === "subiu";
    const d = sobe ? destaques.maiorAlta : destaques.maiorQueda;
    titulo = sobe ? "Quem mais subiu" : "Quem mais caiu";
    heroi = (
      <Destaque
        largura={larguraHeroi}
        vazio={sobe ? "Ninguém subiu no período" : "Ninguém caiu no período"}
        linha={d}
        valor={d?.variacaoPosicao ?? 0}
        sobe={sobe}
        periodo={info.naJanela}
        s={formato === "youtube" ? sl * 0.6 : D.paisagem ? sl * 0.78 : s * 0.96}
      />
    );
    const outros = linhas
      .filter((l) => !l.novo && (sobe ? l.variacaoPosicao > 0 : l.variacaoPosicao < 0) && l !== d)
      .sort((a, b) => (sobe ? b.variacaoPosicao - a.variacaoPosicao : a.variacaoPosicao - b.variacaoPosicao))
      .slice(0, D.nOutros);
    if (outros.length) lista = { rotulo: sobe ? "TAMBÉM SUBIRAM" : "TAMBÉM CAÍRAM", linhas: outros };
  } else {
    const l = destaques.lider;
    titulo = "Líder do Brasil";
    heroi = (
      <Lider
        l={l}
        largura={larguraHeroi}
        s={D.paisagem ? sl * 0.8 : s * 0.95}
        texto={l.novo ? `Chegou ao topo ${info.texto}` : `${comSinal(l.variacaoElo)} de ELO ${info.texto} · #${l.atual.posicaoMundial} no mundo`}
      />
    );
    lista = { rotulo: "NA COLA", linhas: linhas.slice(1, D.paisagem ? 1 + D.nOutros : formato === "stories" ? 6 : 4) };
  }

  const blocoLista = lista ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 * s, width: larguraLista }}>
      {lista.rotulo ? (
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO }}>{lista.rotulo}</div>
      ) : null}
      <ListaCurta linhas={lista.linhas} s={D.paisagem ? sl * 0.95 : formato === "stories" ? sl : sl * (lista.rotulo ? 0.95 : 1)} periodo={periodo} largura={larguraLista} grafico={D.grafico} />
    </div>
  ) : null;

  const tituloEl = (
    <div style={{ display: "flex", fontFamily: "Barlow", fontSize: D.tamanhoTitulo, lineHeight: 0.95, margin: `${22 * s}px 0 ${30 * s}px` }}>
      {titulo}
    </div>
  );

  return (
    <Moldura jogo={jogo} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita={info.rotulo.toUpperCase()} />
      {D.paisagem ? (
        <div style={{ display: "flex", flex: 1, gap: 60 * s, alignItems: "stretch" }}>
          <div style={{ display: "flex", flexDirection: "column", width: larguraHeroi, justifyContent: "center" }}>
            {tituloEl}
            {heroi}
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: larguraLista, justifyContent: "center" }}>{blocoLista}</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {tituloEl}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: 44 * s, justifyContent: formato === "stories" ? "center" : "flex-start" }}>
            {heroi}
            {blocoLista}
          </div>
        </div>
      )}
    </Moldura>
  );
}

/** Contas que ganham cartão de destaque: todo o top do jogo. */
export function jogadoresComCartao(jogoId: JogoId) {
  return rankingDoJogo(jogoId, "7d").map((l) => ({ slug: l.jogador.slug, nick: l.conta.nickNoJogo, posicao: l.atual.posicaoBR }));
}

function linhaDoJogador(jogoId: JogoId, periodo: Periodo, slug: string) {
  return rankingDoJogo(jogoId, periodo).find((l) => l.jogador.slug === slug) ?? null;
}

/** Cartão quadrado de destaque do jogador: ELO grande, variação e mini gráfico. */
export function elementoCartaoJogador({ jogoId, periodo, slug }: { jogoId: JogoId; periodo: Periodo; slug: string }) {
  const jogo = buscarJogo(jogoId)!;
  const info = infoPeriodo(periodo);
  const l = linhaDoJogador(jogoId, periodo, slug);
  const s = 1;
  if (!l) return null;
  const serie = serieDaConta(l.conta.id, jogoId, periodo, 40);
  const v = l.variacaoElo;
  const corVar = v > 0 ? SOBE : v < 0 ? CAI : CLARO;
  return (
    <Moldura jogo={jogo} largura={1080} altura={1080} padding="62px 72px 48px" s={s} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita="DESTAQUE" />
      <div style={{ display: "flex", alignItems: "center", gap: 34, marginTop: 44 }}>
        <AvatarCartao nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} uf={l.jogador.uf} tamanho={170} />
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: caber(l.conta.nickNoJogo, 700, 104), lineHeight: 1 }}>
            {l.conta.nickNoJogo}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, color: CLARO }}>
            <SeloFaccaoCartao jogoId={jogoId} faccao={l.conta.faccaoPrincipal} tamanho={26} />
            <div style={{ display: "flex" }}>{`#${l.atual.posicaoBR} do Brasil · #${l.atual.posicaoMundial} no mundo`}</div>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 40, marginTop: 30 }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 40, color: AMARELO, letterSpacing: 2 }}>ELO</div>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 280, lineHeight: 0.86 }}>{l.atual.elo}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingBottom: 14 }}>
          {l.novo ? (
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 72, color: "#86a3ff" }}>NOVO NO TOP</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14, color: corVar }}>
                {v !== 0 ? <Triangulo tamanho={56} cor={corVar} paraBaixo={v < 0} /> : null}
                <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 110, lineHeight: 1 }}>{comSinal(v)}</div>
              </div>
              <div style={{ display: "flex", fontSize: 30, color: "#fff" }}>{`de ELO ${info.naJanela}`}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 30, color: CLARO }}>
                <Seta linha={l} tamanho={30} />
                <div style={{ display: "flex" }}>{l.variacaoPosicao === 0 ? "mesma posição" : "posições"}</div>
              </div>
            </div>
          )}
        </div>
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "flex-end" }}>
        <MiniGrafico pontos={serie} largura={936} altura={170} cor={v >= 0 ? SOBE : CAI} area />
      </div>
    </Moldura>
  );
}

/** Legenda sugerida para acompanhar o cartão. */
export function legendaCartao(jogoId: JogoId, periodo: Periodo, modelo: ModeloRanking): string {
  const jogo = buscarJogo(jogoId)!;
  const linhas = rankingDoJogo(jogoId, periodo);
  const destaques = destaquesDoRanking(linhas);
  const info = infoPeriodo(periodo);
  const aviso = " (dados fictícios)";
  if (modelo === "top10") {
    const lista = linhas
      .slice(0, 10)
      .map((l) => `${l.atual.posicaoBR}. ${l.conta.nickNoJogo} (${l.atual.elo})`)
      .join("\n");
    return `Top 10 brasileiro de ${jogo.nome} ${info.curto}${aviso}:\n${lista}`;
  }
  if (modelo === "subiu") {
    const d = destaques.maiorAlta;
    return d
      ? `${d.conta.nickNoJogo} foi quem mais subiu no ranking BR de ${jogo.nome} ${info.texto}: ${d.variacaoPosicao} posições, agora em #${d.atual.posicaoBR} com ${d.atual.elo} de ELO${aviso}.`
      : `Ninguém subiu no ranking BR de ${jogo.nome} ${info.texto}${aviso}.`;
  }
  if (modelo === "caiu") {
    const d = destaques.maiorQueda;
    return d
      ? `${d.conta.nickNoJogo} foi quem mais caiu no ranking BR de ${jogo.nome} ${info.texto}: ${-d.variacaoPosicao} posições, agora em #${d.atual.posicaoBR}${aviso}.`
      : `Ninguém caiu no ranking BR de ${jogo.nome} ${info.texto}${aviso}.`;
  }
  const l = destaques.lider;
  return `${l.conta.nickNoJogo} é o nº 1 do Brasil em ${jogo.nome}, com ${l.atual.elo} de ELO${aviso}.`;
}

export function legendaCartaoJogador(jogoId: JogoId, periodo: Periodo, slug: string): string {
  const jogo = buscarJogo(jogoId)!;
  const info = infoPeriodo(periodo);
  const l = linhaDoJogador(jogoId, periodo, slug);
  if (!l) return "";
  const aviso = " (dados fictícios)";
  const variacao = l.novo
    ? `estreou no top ${info.texto}`
    : `${comSinal(l.variacaoElo)} de ELO ${info.texto}${
        l.variacaoPosicao ? ` e ${l.variacaoPosicao > 0 ? "subiu" : "caiu"} ${Math.abs(l.variacaoPosicao)} posições` : ""
      }`;
  return `${l.conta.nickNoJogo} está em #${l.atual.posicaoBR} do Brasil em ${jogo.nome}, com ${l.atual.elo} de ELO: ${variacao}${aviso}.`;
}
