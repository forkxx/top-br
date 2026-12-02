// Capa de abertura do ranking do dia, da semana ou do mês: o #1 de cada jogo numa carta colecionável, em leque,
// com reflexo e grade neon no chão, partículas douradas e o título "RANKING / DA SEMANA" (ou "DO DIA", "DO MÊS"). Quando um jogo acabou de virar de temporada, o selo "NOVA TEMPORADA" fica acima da carta do líder dele. Abre a sequência de postagens; os slides de cada jogo
// vêm depois (a capa do jogo com o top 3). Desenhada pelo ImageResponse (Satori): só flexbox e
// estilos inline.

import type { ReactElement } from "react";
import {
  AMARELO,
  CartaVitrine,
  CLARO,
  ESCURO,
  LogoMarca,
  paraCartao,
  rgba,
  STORIES_BASE,
  STORIES_TOPO,
} from "./cartoes";
import { fonteDoJogo } from "./dados";
import { diaMes, diaMesHora } from "./formato";
import { JOGOS, buscarJogo, infoPeriodo } from "./jogos";
import { MARCA_CARTAO } from "./marca";
import { VERDE_MARCA, uriHexagonos } from "./fundo-hex";
import { dataDaColeta, janelaDoPeriodo, rankingDoJogo } from "./ranking";
import { duracaoTexto, janelaGeral } from "./janela";
import { temporadaNova } from "./temporada-nova";
import type { Jogo, JogoId, LinhaRanking, Periodo } from "./tipos";
import type { FormatoAbertura } from "./cartoes-config";


/** Ordem das cartas da esquerda para a direita: o WC3 no centro. */
const ORDEM: JogoId[] = ["aom", "aoe2", "wc3", "aoe4", "sc2"];

interface Lider {
  jogo: Jogo;
  l: LinhaRanking;
  /** O jogo virou de temporada há pouco: selo "NOVA TEMPORADA" acima da carta. */
  nova: boolean;
}

function lideres(periodo: Periodo): Lider[] {
  return ORDEM.map((id) => {
    const jogo = buscarJogo(id);
    const l = jogo ? rankingDoJogo(id, periodo)[0] : undefined;
    return jogo && l ? { jogo, l: paraCartao(l), nova: !!temporadaNova(id, periodo) } : null;
  }).filter((x): x is Lider => !!x);
}

function fimDaSemana() {
  const ds = JOGOS.map((j) => dataDaColeta(j.id)).filter((d): d is Date => !!d);
  return ds.length ? new Date(Math.max(...ds.map((d) => d.getTime()))) : null;
}

/** Janela do período: "25/11 a 02/12" (semana e mês) ou "01/12 a 02/12" (as últimas 24 h). */
function periodoTexto(periodo: Periodo) {
  const fim = fimDaSemana();
  if (!fim) return "";
  // Semana ou mês com histórico ainda curto: começa na coleta mais antiga usada (pedido do Max) e diz quantos dias são.
  const g = janelaGeral(ORDEM.map((id) => janelaDoPeriodo(id, periodo)));
  if (g) return `${diaMes(new Date(g.desde))} a ${diaMes(fim)} (${duracaoTexto(g.horas)})`;
  return `${diaMes(new Date(fim.getTime() - infoPeriodo(periodo).horas * 3600_000))} a ${diaMes(fim)}`;
}

function fontes() {
  const lista = [...new Set(lideres("7d").map(({ jogo }) => fonteDoJogo(jogo.id) ?? jogo.fonte))];
  const fim = fimDaSemana();
  return `Dados: ${lista.join(", ")}${fim ? ` · ${diaMesHora(fim)}` : ""}`;
}

/** Posição de cada carta no leque, para `n` cartas numa largura útil `util`: o centro maior e por cima. */
function posicoes(n: number, util: number) {
  const todas = [
    { w: 205, dx: -402, dy: 96, giro: -8 },
    { w: 240, dx: -220, dy: 44, giro: -4 },
    { w: 300, dx: 0, dy: 0, giro: 0 },
    { w: 240, dx: 220, dy: 44, giro: 4 },
    { w: 205, dx: 402, dy: 96, giro: 8 },
  ];
  // Com menos de 5 jogos com dados, usa as posições do meio.
  const ini = Math.floor((5 - n) / 2);
  return todas.slice(ini, ini + n).map((p) => ({ ...p, cx: util / 2 + p.dx, h: Math.round(p.w * 1.5) }));
}

/** Ordem de desenho: das pontas para o centro, para a carta do meio ficar por cima. */
function ordemDesenho(n: number) {
  const meio = (n - 1) / 2;
  return [...Array(n).keys()].sort((a, b) => Math.abs(b - meio) - Math.abs(a - meio));
}

/** Gerador pseudoaleatório com semente fixa: as partículas saem sempre no mesmo lugar. */
function sorteio(semente: number) {
  let s = semente;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

/** (Ideia 15) Partículas douradas: pontos desfocados e brilhos de quatro pontas em volta das cartas. */
function Particulas({ largura, altura, de, ate }: { largura: number; altura: number; de: number; ate: number }) {
  const r = sorteio(42);
  const n = Math.round(70 * (altura / 1350));
  const itens = Array.from({ length: n }, () => ({ x: r() * largura, y: de + r() * (ate - de), t: r(), o: 0.3 + r() * 0.7 }));
  return (
    <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <filter id="desfoque" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      {itens.map((p, i) =>
        p.t > 0.75 ? (
          <path
            key={i}
            d={`M ${p.x} ${p.y - 16} Q ${p.x + 2} ${p.y - 2} ${p.x + 16} ${p.y} Q ${p.x + 2} ${p.y + 2} ${p.x} ${p.y + 16} Q ${p.x - 2} ${p.y + 2} ${p.x - 16} ${p.y} Q ${p.x - 2} ${p.y - 2} ${p.x} ${p.y - 16} Z`}
            fill="#fff3b0"
            opacity={p.o}
          />
        ) : (
          <circle key={i} cx={p.x} cy={p.y} r={1.5 + p.t * 5} fill="#ffd60a" opacity={p.o * 0.8} filter={p.t > 0.5 ? "url(#desfoque)" : undefined} />
        ),
      )}
    </svg>
  );
}

/** Leque das cartas com o reflexo no chão (ideia 14) logo abaixo. */
function Leque({ util, ls }: { util: number; ls: Lider[] }) {
  const pos = posicoes(ls.length, util);
  const alturaCartas = Math.max(...pos.map((p) => p.dy + p.h)) + 60;
  const reflexo = 170;
  return (
    <div style={{ display: "flex", position: "relative", width: util, height: alturaCartas + reflexo - 64 }}>
      {/* Chão: brilho largo e, sob cada carta, um reflexo na cor do jogo que some para baixo. */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 0,
          top: alturaCartas - 64,
          width: util,
          height: reflexo,
          backgroundImage: `radial-gradient(ellipse ${util * 0.5}px 80px at 50% 10px, rgba(255,226,122,.22) 0%, rgba(255,226,122,0) 100%)`,
        }}
      />
      {ordemDesenho(ls.length).map((i) => {
        const p = pos[i];
        return (
          <div
            key={`r-${i}`}
            style={{
              display: "flex",
              position: "absolute",
              left: p.cx - p.w / 2 + 10,
              top: alturaCartas - 56 + p.dy * 0.3,
              width: p.w - 20,
              height: 120,
              borderRadius: 18,
              backgroundImage: `linear-gradient(180deg, ${rgba(ls[i].jogo.cor, 0.45)} 0%, ${rgba(ls[i].jogo.cor, 0.12)} 45%, ${rgba(ls[i].jogo.cor, 0)} 100%)`,
              transform: `skewX(${-p.giro * 1.5}deg)`,
            }}
          />
        );
      })}
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 0,
          top: alturaCartas - 60,
          width: util,
          height: 3,
          backgroundImage: "linear-gradient(90deg, rgba(255,214,10,0), rgba(255,240,180,.8), rgba(255,214,10,0))",
        }}
      />
      {ordemDesenho(ls.length).map((i) => {
        const p = pos[i];
        const { jogo, l } = ls[i];
        return (
          <div key={jogo.id} style={{ display: "flex", position: "absolute", left: p.cx - p.w / 2, top: p.dy + 30, transform: `rotate(${p.giro}deg)` }}>
            <CartaVitrine jogo={jogo} l={l} w={p.w} h={p.h} lado={Math.sign(p.giro)} />
          </div>
        );
      })}
      {/* Selos de nova temporada por cima de todas as cartas, para a carta vizinha não tampar. */}
      {ls.map(({ jogo, nova }, i) => {
        const p = pos[i];
        return nova ? (
          <div key={`selo-${jogo.id}`} style={{ display: "flex", position: "absolute", left: p.cx - p.w / 2, top: p.dy + 30, width: p.w, height: p.h, transform: `rotate(${p.giro}deg)` }}>
            <SeloTemporada {...faixaVisivel(pos, i)} />
          </div>
        ) : null;
      })}
    </div>
  );
}

/** Selo "NOVA TEMPORADA" logo acima da carta do líder de um jogo que acabou de virar de temporada. */
/**
 * Faixa da carta `i` que a carta vizinha (a que fica mais perto do centro e por cima) não cobre: o
 * selo vai só nessa faixa, para não parecer que está em cima da carta do jogo ao lado.
 */
function faixaVisivel(pos: ReturnType<typeof posicoes>, i: number) {
  const meio = (pos.length - 1) / 2;
  const p = pos[i];
  const folga = 14;
  if (i === meio) return { esquerda: 0, largura: p.w };
  const vizinha = pos[i > meio ? i - 1 : i + 1];
  if (i > meio) {
    const cobre = Math.max(0, vizinha.cx + vizinha.w / 2 - (p.cx - p.w / 2)) + folga;
    return { esquerda: cobre, largura: p.w - cobre };
  }
  const cobre = Math.max(0, p.cx + p.w / 2 - (vizinha.cx - vizinha.w / 2)) + folga;
  return { esquerda: 0, largura: p.w - cobre };
}

function SeloTemporada({ largura, esquerda = 0 }: { largura: number; esquerda?: number }) {
  const k = Math.min(1, largura / 260);
  const altura = Math.round(46 * k);
  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        left: esquerda,
        top: -altura - 10 * k,
        width: largura,
        height: altura,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: altura / 2,
        background: "linear-gradient(160deg, #fff27a, #ffd60a)",
        boxShadow: `0 0 ${24 * k}px rgba(255,214,10,.6), 0 ${6 * k}px ${14 * k}px rgba(0,0,0,.45)`,
        color: "#1a1400",
        fontFamily: "Barlow, CJK",
        // Encolhe para caber na faixa visível da carta.
        fontSize: Math.min(27 * k, (largura - 16) / 7.4),
        letterSpacing: 1 * k,
        lineHeight: 1,
      }}
    >
      NOVA TEMPORADA
    </div>
  );
}

/** (Ideia 6) Chão com grade neon em perspectiva, do horizonte `y` até a base. */
function GradeChao({ largura, altura, y }: { largura: number; altura: number; y: number }) {
  const cx = largura / 2;
  const fugas = Array.from({ length: 25 }, (_, i) => `M ${cx + (i - 12) * 18} ${y} L ${cx + (i - 12) * 160} ${altura}`);
  const horizontais = Array.from({ length: 9 }, (_, i) => y + Math.pow(i / 8, 1.8) * (altura - y));
  return (
    <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <linearGradient id="grade" x1="0" y1={y} x2="0" y2={altura} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffd60a" stopOpacity="0" />
          <stop offset="0.4" stopColor="#ffd60a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffd60a" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      {fugas.map((d) => (
        <path key={d} d={d} stroke="url(#grade)" strokeWidth="2" />
      ))}
      {horizontais.map((yy) => (
        <path key={yy} d={`M 0 ${yy} L ${largura} ${yy}`} stroke="url(#grade)" strokeWidth="2" />
      ))}
    </svg>
  );
}

const DISPOSICAO: Record<FormatoAbertura, { largura: number; altura: number; s: number; padding: string; px: number; topo: number }> = {
  feed: { largura: 1080, altura: 1350, s: 1, padding: "56px 50px 40px", px: 50, topo: 14 },
  stories: { largura: 1080, altura: 1920, s: 1.2, padding: `${STORIES_TOPO}px 50px ${STORIES_BASE}px`, px: 50, topo: 18 },
};


/** Capa de abertura do ranking do dia, da semana ou do mês com o #1 de cada jogo. */
export function elementoAbertura(formato: FormatoAbertura, periodo: Periodo = "7d"): ReactElement {
  const D = DISPOSICAO[formato];
  const { largura, altura, s } = D;
  const util = largura - 2 * D.px;
  const ls = lideres(periodo);
  const fim = fimDaSemana();
  const stories = formato === "stories";
  return (
    <div style={{ display: "flex", width: largura, height: altura, position: "relative", fontFamily: "Inter, CJK", color: "#fff", background: ESCURO }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página */}
      <img src={uriHexagonos(VERDE_MARCA, largura, altura)} width={largura} height={altura} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: 0,
          top: 0,
          width: largura,
          height: altura,
          backgroundImage: `radial-gradient(ellipse ${largura * 0.7}px ${altura * 0.4}px at 50% 58%, rgba(255,214,10,.16) 0%, rgba(255,214,10,0) 100%)`,
        }}
      />
      <GradeChao largura={largura} altura={altura} y={altura * (stories ? 0.61 : 0.66)} />
      <Particulas largura={largura} altura={altura} de={altura * (stories ? 0.27 : 0.26)} ate={altura * 0.85} />
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: largura, height: D.topo, background: AMARELO }} />
      <div style={{ display: "flex", flexDirection: "column", width: largura, height: altura, padding: D.padding, position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", padding: "0 10px" }}>
          {/* (Ideia 2) "RANKING" gigante e "DA SEMANA" numa faixa amarela levemente inclinada. */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", marginTop: 16 * s }}>
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: stories ? 240 : 190, lineHeight: 0.85, letterSpacing: -2, textShadow: `0 0 ${50 * s}px rgba(255,214,10,.45)` }}>
              RANKING
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 6 * s,
                padding: `${4 * s}px ${22 * s}px`,
                background: AMARELO,
                color: ESCURO,
                fontFamily: "Barlow, CJK",
                fontSize: stories ? 80 : 64,
                lineHeight: 1,
                transform: "rotate(-2deg)",
              }}
            >
              {infoPeriodo(periodo).curto.toUpperCase()}
            </div>
          </div>
          {fim ? <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: stories ? 40 : 34, color: CLARO, marginTop: 14 * s }}>{periodoTexto(periodo)}</div> : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Leque util={util} ls={ls} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "0 10px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10 * s,
              borderTop: "2px solid rgba(255,255,255,.22)",
              paddingTop: 16 * s,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 * s }}>
              <LogoMarca tamanho={36 * s} />
              <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 32 * s, color: "#fff" }}>{MARCA_CARTAO}</div>
            </div>
            {/* Chamada para o carrossel: os slides de cada jogo vêm depois desta capa. */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12 * s,
                padding: `${8 * s}px ${14 * s}px ${8 * s}px ${22 * s}px`,
                borderRadius: 999,
                background: AMARELO,
                color: ESCURO,
                fontFamily: "Barlow, CJK",
                fontSize: 30 * s,
                letterSpacing: 1,
                boxShadow: `0 0 ${30 * s}px rgba(255,214,10,.45)`,
              }}
            >
              DESLIZE PARA VER
              <svg width={34 * s} height={34 * s} viewBox="0 0 24 24">
                <path d="M4 12 H18 M12 5 L19 12 L12 19" fill="none" stroke={ESCURO} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function legendaAbertura(periodo: Periodo = "7d"): string {
  const ls = lideres(periodo);
  if (!ls.length) return "";
  const semana = periodoTexto(periodo);
  const novas = ls.filter((x) => x.nova).map(({ jogo }) => jogo.nome);
  const lista = ls.map(({ jogo, l }) => `${jogo.sigla}: ${l.conta.nickNoJogo} (${l.atual.elo} de ${jogo.rating})`).join(" · ");
  const aviso = novas.length ? ` Nova temporada em ${novas.join(" e ")}.` : "";
  return `Ranking ${infoPeriodo(periodo).curto}${semana ? ` (${semana})` : ""}: os líderes do Brasil em ${ls.length} jogos de RTS. ${lista}.${aviso} ${fontes()}.`;
}
