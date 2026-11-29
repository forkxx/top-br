// Cartões para redes sociais: stories 9:16, feed 1:1, horizontal 16:9 e
// thumbnail do YouTube, mais o cartão quadrado de destaque do jogador.
// O JSX daqui é desenhado pelo ImageResponse (Satori), que só entende flexbox
// e estilos inline, por isso não usa as classes do site.

import type { ReactNode } from "react";
import { corDaFaccao, faccaoVisivel } from "./faccoes";
import { comSinal, diaMes, taxaVitoria } from "./formato";
import { buscarJogo, infoPeriodo, rotuloRating } from "./jogos";
import { MARCA } from "./marca";
import { fonteDoJogo } from "./dados";
import { fotoPronta } from "./fotos-cartao";
import { ICONES_FACCAO } from "./icones-faccao";
import { iconeFaccaoCartao } from "./icones-faccao-cartao";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { dataDaColeta, destaquesDoRanking, rankingDoJogo, serieDaConta } from "./ranking";
import type { Jogo, JogoId, LinhaRanking, Periodo } from "./tipos";

export * from "./cartoes-config";
import { CARTA, FORMATOS, type FormatoCartao, type ModeloRanking } from "./cartoes-config";
import { misturar, tierDaCarta } from "./carta";

/**
 * As fontes dos cartões só cobrem o alfabeto latino. Um caractere fora disso (emoji, cirílico,
 * chinês) faria o gerador de imagem baixar fontes extras da internet no build, e uma falha
 * derrubaria a publicação. Nos cartões, esses caracteres saem do nick.
 */
function nickDoCartao(nick: string) {
  const limpo = nick.replace(/[^\u0020-\u007e\u00a0-\u024f]/gu, "").replace(/\s+/g, " ").trim();
  return limpo || "Jogador";
}

function paraCartao(l: LinhaRanking): LinhaRanking {
  const nick = nickDoCartao(l.conta.nickNoJogo);
  return { ...l, conta: { ...l.conta, nickNoJogo: nick }, jogador: { ...l.jogador, nick } };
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

/** Avatar do cartão: foto quando houver (já conferida em fotos-cartao.ts), senão o ícone de interrogação. */
function AvatarCartao({ fotoUrl: url, tamanho, uf }: { nome: string; fotoUrl: string | null; tamanho: number; uf?: string }) {
  const fotoUrl = fotoPronta(url);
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
            background: "#16251d",
            border: `${Math.max(1, Math.round(tamanho * 0.025))}px solid #2b3d33`,
            color: "#9fb0a6",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "Barlow",
            fontSize: tamanho * 0.52,
          }}
        >
          ?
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

/** Ícone da raça no cartão: a imagem enviada, ou o desenho de reserva se ela não abrir. */
function IconeFaccaoCartao({ jogoId, faccao, tamanho }: { jogoId: JogoId; faccao: string; tamanho: number }) {
  const img = iconeFaccaoCartao(faccao);
  if (img) {
    // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
    return <img src={img} width={tamanho} height={tamanho} alt="" style={{ width: tamanho, height: tamanho, flexShrink: 0 }} />;
  }
  const cor = corDaFaccao(jogoId, faccao);
  if (ICONES_FACCAO[faccao]) {
    return (
      <svg width={tamanho * 0.8} height={tamanho * 0.8} viewBox="0 0 16 16">
        <path d={ICONES_FACCAO[faccao]} fill={cor} fillRule="evenodd" />
      </svg>
    );
  }
  return <div style={{ display: "flex", width: tamanho * 0.55, height: tamanho * 0.55, borderRadius: 99, background: cor }} />;
}

function SeloFaccaoCartao({ jogoId, faccao: bruta, tamanho }: { jogoId: JogoId; faccao: string; tamanho: number }) {
  const faccao = faccaoVisivel(jogoId, bruta);
  if (!faccao) return null;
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
      <div style={{ display: "flex", margin: `${-tamanho * 0.3}px 0 ${-tamanho * 0.3}px ${-tamanho * 0.4}px` }}>
        <IconeFaccaoCartao jogoId={jogoId} faccao={faccao} tamanho={tamanho * 1.3} />
      </div>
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
  colunas = 1,
  espaco = 1,
  marcar = false,
}: {
  linhas: LinhaRanking[];
  s: number;
  periodo: Periodo;
  largura: number;
  grafico?: boolean;
  /** Divide a lista em colunas lado a lado (a 1ª coluna fica com a sobra). */
  colunas?: number;
  /** Multiplica o espaço entre as linhas. */
  espaco?: number;
  /** Põe um tracejado pequeno em cada linha, para o Max colar o @ do jogador (stories). */
  marcar?: boolean;
}) {
  if (colunas > 1) {
    const vao = 56 * s;
    const porColuna = Math.ceil(linhas.length / colunas);
    const larguraColuna = Math.floor((largura - vao * (colunas - 1)) / colunas);
    return (
      <div style={{ display: "flex", gap: vao, width: largura, alignItems: "flex-start" }}>
        {Array.from({ length: colunas }, (_, i) => (
          <ListaCurta
            key={i}
            linhas={linhas.slice(i * porColuna, (i + 1) * porColuna)}
            s={s}
            periodo={periodo}
            largura={larguraColuna}
            grafico={grafico}
            espaco={espaco}
            marcar={marcar}
          />
        ))}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 * s * espaco, width: largura }}>
      {linhas.map((l) => {
        const serie = serieDaConta(l.conta.id, l.conta.jogoId, periodo, 24);
        const subiu = serie.length > 1 && serie[serie.length - 1] >= serie[0];
        const lider = l.atual.posicaoBR === 1;
        // O líder ganha uma faixa com brilho dourado, para se destacar no print.
        const brilho = lider
          ? {
              background: `linear-gradient(90deg, ${rgba("#ffd60a", 0.34)} 0%, ${rgba("#e0a21b", 0.16)} 45%, rgba(255,214,10,0) 100%)`,
              border: `${Math.max(1, 2 * s)}px solid ${rgba("#ffd60a", 0.55)}`,
              borderRadius: 14 * s,
              margin: `${-6 * s}px ${-14 * s}px`,
              padding: `${6 * s}px ${14 * s}px`,
              width: largura + 28 * s,
            }
          : { width: largura };
        const faccao = faccaoVisivel(l.conta.jogoId, l.conta.faccaoPrincipal);
        return (
          <div key={l.conta.id} style={{ display: "flex", alignItems: "center", gap: 16 * s, fontSize: 32 * s, ...brilho }}>
            <div style={{ display: "flex", width: 52 * s, fontFamily: "Barlow", fontSize: 46 * s, color: AMARELO }}>
              {l.atual.posicaoBR}
            </div>
            <AvatarCartao nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={48 * s} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10 * s,
                // Com o tracejado, o nick fica do tamanho natural e o tracejado ocupa o resto até o gráfico.
                ...(marcar ? { flexGrow: 0, flexShrink: 1, flexBasis: "auto" } : { flexGrow: 1, flexShrink: 1, flexBasis: 0 }),
                overflow: "hidden",
              }}
            >
              {faccao ? <IconeFaccaoCartao jogoId={l.conta.jogoId} faccao={faccao} tamanho={40 * s} /> : null}
              <div style={{ display: "flex", fontWeight: 500, overflow: "hidden", whiteSpace: "nowrap" }}>{l.conta.nickNoJogo}</div>
            </div>
            {marcar ? (
              <div
                style={{
                  display: "flex",
                  flexGrow: 1,
                  flexShrink: 0,
                  minWidth: 64 * s,
                  maxWidth: 260 * s,
                  marginLeft: "auto",
                  height: 38 * s,
                  border: "2px dashed rgba(255,255,255,.28)",
                  borderRadius: 10 * s,
                }}
              />
            ) : null}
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
        {`Agora #${linha.atual.posicaoBR} do Brasil com ${linha.atual.elo} de ${rotuloRating(linha.conta.jogoId)} (${comSinal(linha.variacaoElo)})`}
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
          <div style={{ display: "flex" }}>{`de ${rotuloRating(l.conta.jogoId)}`}</div>
          <SeloFaccaoCartao jogoId={l.conta.jogoId} faccao={l.conta.faccaoPrincipal} tamanho={26 * s} />
        </div>
        <div style={{ display: "flex", fontSize: 30 * s, marginTop: 10 * s, color: CLARO }}>{texto}</div>
      </div>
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
  const icone = iconeJogoCartao(jogo.id);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 * s }}>
      {icone ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
        <img src={icone} width={84 * s} height={84 * s} alt="" style={{ width: 84 * s, height: 84 * s, margin: `${-18 * s}px 0` }} />
      ) : null}
      <div style={{ display: "flex", flex: 1, fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 }}>
        {`${jogo.nome.toUpperCase()} · RANKING BR`}
      </div>
      {direita ? <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 30 * s, color: CLARO }}>{direita}</div> : null}
    </div>
  );
}

function rodapeTexto(jogo: Jogo) {
  const data = dataDaColeta(jogo.id);
  return `Dados: ${fonteDoJogo(jogo.id) ?? jogo.fonte}${data ? ` · ${diaMes(data)}` : ""}`;
}

/** " · #812 no mundo", ou nada quando a fonte não informa a posição mundial. */
function noMundo(l: LinhaRanking) {
  return l.atual.posicaoMundial ? ` · #${l.atual.posicaoMundial} no mundo` : "";
}

/** Cartão para um jogo que ainda não tem coleta. */
function cartaoSemDados(jogo: Jogo, largura: number, altura: number) {
  return (
    <Moldura jogo={jogo} largura={largura} altura={altura} padding="72px" s={1} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={1} />
      <div style={{ display: "flex", flex: 1, alignItems: "center", fontFamily: "Barlow", fontSize: 96, lineHeight: 1 }}>
        Sem dados ainda
      </div>
    </Moldura>
  );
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
  /** Ajustes do cartão do top: escala da lista, colunas, espaço entre linhas e tamanho do título. */
  top: { sl: number; colunas: number; espaco: number; titulo: number };
  /** Tracejado em cada linha da lista para marcar (@) os jogadores. Só no stories. */
  marcar: boolean;
}

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  feed: {
    paisagem: false, s: 1, sl: 0.9, padding: "56px 72px 44px", px: 72, tamanhoTitulo: 84, nTop: 15, nOutros: 2, fracaoLista: 1, grafico: true,
    top: { sl: 0.84, colunas: 1, espaco: 0.55, titulo: 72 }, marcar: false,
  },
  stories: {
    paisagem: false, s: 1.25, sl: 1.3, padding: "130px 80px 110px", px: 80, tamanhoTitulo: 124, nTop: 15, nOutros: 4, fracaoLista: 1, grafico: true,
    top: { sl: 1.14, colunas: 1, espaco: 0.95, titulo: 112 }, marcar: true,
  },
  horizontal: {
    paisagem: true, s: 1.1, sl: 1.02, padding: "72px 96px 56px", px: 96, tamanhoTitulo: 150, nTop: 15, nOutros: 5, fracaoLista: 0.56, grafico: true,
    top: { sl: 1.12, colunas: 2, espaco: 1.25, titulo: 110 }, marcar: false,
  },
  youtube: {
    paisagem: true, s: 0.8, sl: 1.05, padding: "46px 60px 36px", px: 60, tamanhoTitulo: 100, nTop: 15, nOutros: 3, fracaoLista: 0.54, grafico: false,
    top: { sl: 0.86, colunas: 2, espaco: 0.7, titulo: 72 }, marcar: false,
  },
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
  const linhas = rankingDoJogo(jogoId, periodo).map(paraCartao);
  const destaques = destaquesDoRanking(linhas);
  const info = infoPeriodo(periodo);
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s, sl } = D;
  if (linhas.length === 0) return cartaoSemDados(jogo, dim.largura, dim.altura);

  const util = dim.largura - 2 * D.px;
  const larguraLista = D.paisagem ? Math.floor((util - 60 * s) * D.fracaoLista) : util;
  const larguraHeroi = D.paisagem ? util - 60 * s - larguraLista : util;
  let titulo = "";
  let heroi: ReactNode = null;
  let lista: { rotulo?: string; linhas: LinhaRanking[] } | null = null;

  if (modelo === "top10") {
    titulo = `Top ${Math.min(D.nTop, linhas.length)} BR ${info.curto}`;
    if (D.paisagem && D.top.colunas === 1) {
      const l = destaques.lider!;
      heroi = <Lider l={l} s={sl * 0.7} largura={larguraHeroi} texto={`Nº 1 do Brasil${noMundo(l)}`} />;
    }
    lista = { linhas: linhas.slice(0, D.nTop) };
  } else if (modelo === "subiu" || modelo === "caiu") {
    const sobe = modelo === "subiu";
    const d = sobe ? destaques.maiorAlta : destaques.maiorQueda;
    titulo = sobe ? "Quem mais subiu" : "Quem mais caiu";
    heroi = (
      <Destaque
        largura={larguraHeroi}
        vazio={linhas[0].semHistorico ? "Ainda sem histórico para este período" : sobe ? "Ninguém subiu no período" : "Ninguém caiu no período"}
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
    const l = destaques.lider!;
    titulo = "Líder do Brasil";
    heroi = (
      <Lider
        l={l}
        largura={larguraHeroi}
        s={D.paisagem ? sl * 0.8 : s * 0.95}
        texto={
          l.semHistorico
            ? `Nº 1 do Brasil${noMundo(l)}`
            : l.novo
              ? `Chegou ao topo ${info.texto}`
              : `${comSinal(l.variacaoElo)} de ${jogo.rating} ${info.texto}${noMundo(l)}`
        }
      />
    );
    lista = { rotulo: "NA COLA", linhas: linhas.slice(1, D.paisagem ? 1 + D.nOutros : formato === "stories" ? 6 : 4) };
  }

  const ehTop = modelo === "top10";
  // Cartão do top em colunas (horizontal e YouTube): sem herói, lista na largura toda.
  const empilhado = !D.paisagem || (ehTop && D.top.colunas > 1);
  const larguraBloco = empilhado ? util : larguraLista;
  const escalaLista = ehTop
    ? D.top.sl
    : D.paisagem
      ? sl * 0.95
      : formato === "stories"
        ? sl
        : sl * (lista?.rotulo ? 0.95 : 1);
  const blocoLista = lista ? (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 * s, width: larguraBloco }}>
      {lista.rotulo ? (
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO }}>{lista.rotulo}</div>
      ) : null}
      <ListaCurta
        linhas={lista.linhas}
        s={escalaLista}
        periodo={periodo}
        largura={larguraBloco}
        grafico={D.grafico}
        colunas={ehTop ? D.top.colunas : 1}
        espaco={ehTop ? D.top.espaco : 1}
        marcar={D.marcar}
      />
    </div>
  ) : null;

  const tamanhoTitulo = ehTop ? D.top.titulo : D.tamanhoTitulo;
  const tituloEl = (
    <div
      style={{
        display: "flex",
        fontFamily: "Barlow",
        fontSize: tamanhoTitulo,
        lineHeight: 0.95,
        margin: ehTop ? `${16 * s}px 0 ${22 * s}px` : `${22 * s}px 0 ${30 * s}px`,
      }}
    >
      {titulo}
    </div>
  );

  return (
    <Moldura jogo={jogo} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita={info.rotulo.toUpperCase()} />
      {!empilhado ? (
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
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              gap: 44 * s,
              justifyContent: formato === "stories" || (D.paisagem && ehTop) ? "center" : "flex-start",
            }}
          >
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

/** Texto de "sem histórico" do destaque, em duas linhas para não passar da borda. */
function SemHistorico({ janela, tamanho, centro }: { janela: string; tamanho: number; centro?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: centro ? "center" : "flex-start",
        fontFamily: "Barlow",
        fontSize: tamanho,
        lineHeight: 1.02,
        color: CLARO,
      }}
    >
      <div style={{ display: "flex" }}>SEM HISTÓRICO</div>
      <div style={{ display: "flex" }}>{janela.toUpperCase()}</div>
    </div>
  );
}

/** Variação do destaque do jogador: número grande, "de MMR na semana" e posições. */
function VariacaoDestaque({ l, info, rating, s, centro }: { l: LinhaRanking; info: ReturnType<typeof infoPeriodo>; rating: string; s: number; centro?: boolean }) {
  const v = l.variacaoElo;
  const corVar = v > 0 ? SOBE : v < 0 ? CAI : CLARO;
  if (l.semHistorico) return <SemHistorico janela={info.naJanela} tamanho={56 * s} centro={centro} />;
  if (l.novo) return <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 72 * s, color: "#86a3ff" }}>NOVO NO TOP</div>;
  return (
    <div style={{ display: "flex", flexDirection: centro ? "row" : "column", alignItems: centro ? "center" : "flex-start", gap: (centro ? 28 : 10) * s }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 * s, color: corVar }}>
        {v !== 0 ? <Triangulo tamanho={56 * s} cor={corVar} paraBaixo={v < 0} /> : null}
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 110 * s, lineHeight: 1 }}>{comSinal(v)}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 * s }}>
        <div style={{ display: "flex", fontSize: 30 * s, color: "#fff" }}>{`de ${rating} ${info.naJanela}`}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 * s, fontSize: 30 * s, color: CLARO }}>
          <Seta linha={l} tamanho={30 * s} />
          <div style={{ display: "flex" }}>{l.variacaoPosicao === 0 ? "mesma posição" : "posições"}</div>
        </div>
      </div>
    </div>
  );
}

/** Formatos do destaque do jogador: quadrado (feed) e 9:16 (stories). */
export type FormatoJogador = "feed" | "stories";

/** Destaque do jogador: rating (ELO ou MMR) grande, variação e mini gráfico, no feed 1:1 ou no stories 9:16. */
export function elementoCartaoJogador({
  jogoId,
  periodo,
  slug,
  formato = "feed",
}: {
  jogoId: JogoId;
  periodo: Periodo;
  slug: string;
  formato?: FormatoJogador;
}) {
  const jogo = buscarJogo(jogoId)!;
  const info = infoPeriodo(periodo);
  const achada = linhaDoJogador(jogoId, periodo, slug);
  if (!achada) return null;
  const l = paraCartao(achada);
  const serie = serieDaConta(l.conta.id, jogoId, periodo, 40);
  const v = l.variacaoElo;
  if (formato === "stories") return storiesDoJogador(jogo, l, info, serie);
  const s = 1;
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
            <div style={{ display: "flex" }}>{`#${l.atual.posicaoBR} do Brasil${noMundo(l)}`}</div>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 40, marginTop: 30 }}>
        <div style={{ display: "flex", flexDirection: "column", flexShrink: 0 }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 40, color: AMARELO, letterSpacing: 2 }}>{jogo.rating}</div>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 280, lineHeight: 0.86 }}>{l.atual.elo}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, paddingBottom: 14 }}>
          <VariacaoDestaque l={l} info={info} rating={jogo.rating} s={1} />
        </div>
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "flex-end" }}>
        <MiniGrafico pontos={serie} largura={936} altura={170} cor={v >= 0 ? SOBE : CAI} area />
      </div>
    </Moldura>
  );
}

/** Destaque do jogador no stories (1080×1920): foto grande, espaço para o @ e rating no centro. */
function storiesDoJogador(jogo: Jogo, l: LinhaRanking, info: ReturnType<typeof infoPeriodo>, serie: number[]) {
  const s = 1.25;
  const util = 1080 - 2 * 80;
  const v = l.variacaoElo;
  const a = l.atual;
  const foto = 300;
  const posicoes: [string, string][] = [[`#${a.posicaoBR}`, "NO BRASIL"]];
  if (a.posicaoMundial) posicoes.push([`#${a.posicaoMundial}`, "NO MUNDO"]);
  return (
    <Moldura jogo={jogo} largura={1080} altura={1920} padding="120px 80px 96px" s={s} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita="DESTAQUE" />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, alignItems: "center", justifyContent: "space-between", padding: "56px 0 8px" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              padding: 10,
              borderRadius: 999,
              background: `linear-gradient(160deg, ${AMARELO} 0%, ${jogo.cor} 100%)`,
              boxShadow: `0 0 70px ${rgba(jogo.cor, 0.55)}`,
            }}
          >
            <AvatarCartao nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} uf={l.jogador.uf} tamanho={foto} />
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 26,
              fontFamily: "Barlow",
              fontSize: caber(l.conta.nickNoJogo, util, 140),
              lineHeight: 1,
            }}
          >
            {l.conta.nickNoJogo}
          </div>
          {/* Espaço para o Max colar o @ do jogador no stories. */}
          <div style={{ display: "flex", width: 460, height: 72, marginTop: 20, border: "3px dashed rgba(255,255,255,.3)", borderRadius: 14 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 36, marginTop: 30 }}>
            <SeloFaccaoCartao jogoId={jogo.id} faccao={l.conta.faccaoPrincipal} tamanho={34} />
            {posicoes.map(([n, r], i) => (
              <div
                key={r}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 12,
                  paddingLeft: i ? 36 : 0,
                  borderLeft: i ? "2px solid rgba(255,255,255,.22)" : "none",
                }}
              >
                <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 64, color: i ? "#fff" : AMARELO, lineHeight: 1 }}>{n}</div>
                <div style={{ display: "flex", fontSize: 24, color: CLARO, letterSpacing: 2 }}>{r}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 52, color: AMARELO, letterSpacing: 4 }}>{jogo.rating}</div>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 300, lineHeight: 0.86 }}>{a.elo}</div>
          <div style={{ display: "flex", marginTop: 34 }}>
            <VariacaoDestaque l={l} info={info} rating={jogo.rating} s={1.1} centro />
          </div>
        </div>
        <MiniGrafico pontos={serie} largura={util} altura={220} cor={v >= 0 ? SOBE : CAI} area />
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
  const aviso = "";
  if (linhas.length === 0) return `Ainda não há dados de ${jogo.nome}.`;
  if (modelo === "top10") {
    const top = linhas.slice(0, 15);
    const lista = top.map((l) => `${l.atual.posicaoBR}. ${l.conta.nickNoJogo} (${l.atual.elo})`).join("\n");
    return `Top ${top.length} brasileiro de ${jogo.nome} ${info.curto}${aviso}:\n${lista}`;
  }
  if ((modelo === "subiu" || modelo === "caiu") && linhas[0].semHistorico) {
    return `O ranking BR de ${jogo.nome} ainda não tem histórico para comparar ${info.texto}.`;
  }
  if (modelo === "subiu") {
    const d = destaques.maiorAlta;
    return d
      ? `${d.conta.nickNoJogo} foi quem mais subiu no ranking BR de ${jogo.nome} ${info.texto}: ${d.variacaoPosicao} posições, agora em #${d.atual.posicaoBR} com ${d.atual.elo} de ${jogo.rating}${aviso}.`
      : `Ninguém subiu no ranking BR de ${jogo.nome} ${info.texto}${aviso}.`;
  }
  if (modelo === "caiu") {
    const d = destaques.maiorQueda;
    return d
      ? `${d.conta.nickNoJogo} foi quem mais caiu no ranking BR de ${jogo.nome} ${info.texto}: ${-d.variacaoPosicao} posições, agora em #${d.atual.posicaoBR}${aviso}.`
      : `Ninguém caiu no ranking BR de ${jogo.nome} ${info.texto}${aviso}.`;
  }
  const l = destaques.lider!;
  return `${l.conta.nickNoJogo} é o nº 1 do Brasil em ${jogo.nome}, com ${l.atual.elo} de ${jogo.rating}${aviso}.`;
}

export function legendaCartaoJogador(jogoId: JogoId, periodo: Periodo, slug: string): string {
  const jogo = buscarJogo(jogoId)!;
  const info = infoPeriodo(periodo);
  const l = linhaDoJogador(jogoId, periodo, slug);
  if (!l) return "";
  const aviso = "";
  const variacao = l.semHistorico
    ? "ainda sem histórico para comparar"
    : l.novo
    ? `estreou no top ${info.texto}`
    : `${comSinal(l.variacaoElo)} de ${jogo.rating} ${info.texto}${
        l.variacaoPosicao ? ` e ${l.variacaoPosicao > 0 ? "subiu" : "caiu"} ${Math.abs(l.variacaoPosicao)} posições` : ""
      }`;
  return `${l.conta.nickNoJogo} está em #${l.atual.posicaoBR} do Brasil em ${jogo.nome}, com ${l.atual.elo} de ${jogo.rating}: ${variacao}${aviso}.`;
}

/** Carta colecionável do jogador: moldura (ouro, prata, bronze ou a cor do jogo), retrato, ELO grande e facção. */
export function elementoCarta({ jogoId, slug }: { jogoId: JogoId; slug: string }) {
  const jogo = buscarJogo(jogoId)!;
  const achada = linhaDoJogador(jogoId, "7d", slug);
  if (!achada) return null;
  const l = paraCartao(achada);
  const { largura, altura } = CARTA;
  const tier = tierDaCarta(l.atual.posicaoBR, jogo.cor, jogo.corTexto);
  const icone = iconeJogoCartao(jogoId);
  const a = l.atual;
  const fotoUrl = fotoPronta(l.jogador.fotoUrl);
  const retrato = 520;
  const stats: [string, string][] = [
    [a.posicaoMundial ? `#${a.posicaoMundial}` : "–", "MUNDIAL"],
    [`${a.vitorias}-${a.derrotas}`, "V-D"],
    [`${taxaVitoria(a.vitorias, a.derrotas)}%`, "VITÓRIAS"],
  ];
  return (
    <div
      style={{
        width: largura,
        height: altura,
        display: "flex",
        padding: 26,
        background: `linear-gradient(160deg, ${tier.claro} 0%, ${tier.cor} 38%, ${tier.escuro} 100%)`,
        fontFamily: "Inter",
        color: "#fff",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          borderRadius: 36,
          border: `4px solid ${rgba("#ffffff", 0.35)}`,
          background: `linear-gradient(180deg, ${misturar(jogo.cor, ESCURO, 0.45)} 0%, ${ESCURO} 46%, #040a07 100%)`,
          padding: "40px 52px 36px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {icone ? (
          // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
          <img src={icone} width={560} height={560} alt="" style={{ position: "absolute", right: -150, top: 330, opacity: 0.08 }} />
        ) : null}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minWidth: 150,
              height: 104,
              padding: "0 26px",
              borderRadius: 24,
              background: `linear-gradient(160deg, ${tier.claro}, ${tier.cor})`,
              color: tier.texto,
              fontFamily: "Barlow",
              fontSize: 76,
            }}
          >
            {`#${a.posicaoBR}`}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            {icone ? (
              // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
              <img src={icone} width={112} height={112} alt="" />
            ) : null}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 30 }}>
          <div
            style={{
              display: "flex",
              width: retrato + 24,
              height: retrato + 24,
              borderRadius: 48,
              padding: 12,
              background: `linear-gradient(160deg, ${tier.claro}, ${tier.escuro})`,
            }}
          >
            {fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo ImageResponse
              <img src={fotoUrl} width={retrato} height={retrato} alt="" style={{ borderRadius: 38, objectFit: "cover" }} />
            ) : (
              <div
                style={{
                  display: "flex",
                  width: retrato,
                  height: retrato,
                  borderRadius: 38,
                  background: `linear-gradient(180deg, #1b2b22, #0b1510)`,
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#6f8579",
                  fontFamily: "Barlow",
                  fontSize: 300,
                }}
              >
                ?
              </div>
            )}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            marginTop: 26,
            fontFamily: "Barlow",
            fontSize: caber(l.conta.nickNoJogo, 880, 112),
            lineHeight: 1,
            textAlign: "center",
          }}
        >
          {l.conta.nickNoJogo}
        </div>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 16, marginTop: 14, fontSize: 28, color: CLARO }}>
          {l.conta.faccaoPrincipal ? <SeloFaccaoCartao jogoId={jogoId} faccao={l.conta.faccaoPrincipal} tamanho={28} /> : null}
          <div style={{ display: "flex" }}>{`Brasil${l.jogador.uf ? ` · ${l.jogador.uf}` : ""}`}</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: "auto" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 36, color: tier.claro, letterSpacing: 3 }}>{jogo.rating}</div>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 190, lineHeight: 0.86, color: "#fff" }}>{`${a.elo}`}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingBottom: 8 }}>
            {stats.map(([v, r]) => (
              <div key={r} style={{ display: "flex", alignItems: "baseline", justifyContent: "flex-end", gap: 14 }}>
                <div style={{ display: "flex", fontSize: 22, color: CLARO, letterSpacing: 2 }}>{r}</div>
                <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 52, lineHeight: 1 }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: 26,
            paddingTop: 18,
            borderTop: `2px solid ${rgba("#ffffff", 0.2)}`,
            fontSize: 22,
            color: CLARO,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 32, color: "#fff" }}>
            {`${MARCA.site.toUpperCase()} · ${MARCA.assinatura.toUpperCase()}`}
          </div>
          <div style={{ display: "flex" }}>{rodapeTexto(jogo)}</div>
        </div>
      </div>
    </div>
  );
}

export function legendaCarta(jogoId: JogoId, slug: string): string {
  const jogo = buscarJogo(jogoId)!;
  const l = linhaDoJogador(jogoId, "7d", slug);
  if (!l) return "";
  const fv = faccaoVisivel(jogoId, l.conta.faccaoPrincipal);
  const f = fv ? ` jogando de ${fv}` : "";
  return `Carta de ${l.conta.nickNoJogo}: #${l.atual.posicaoBR} do Brasil em ${jogo.nome}, com ${l.atual.elo} de ${jogo.rating}${f}.`;
}
