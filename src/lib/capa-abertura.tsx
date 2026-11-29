// Capa de abertura do ranking da semana: o #1 de cada jogo numa carta colecionável, em leque,
// com reflexo e grade neon no chão, partículas douradas e o título "RANKING / DA SEMANA". Abre a sequência de postagens; os slides de cada jogo
// vêm depois (a capa do jogo com o top 3). Desenhada pelo ImageResponse (Satori): só flexbox e
// estilos inline.

import type { ReactElement } from "react";
import {
  AMARELO,
  CLARO,
  ESCURO,
  IconeFaccaoCartao,
  LogoMarca,
  NickComSombra,
  OrnamentosCantos,
  RatingBrilhante,
  caber,
  metalico,
  paraCartao,
  rgba,
} from "./cartoes";
import { misturar, tierDaCarta } from "./carta";
import { fonteDoJogo } from "./dados";
import { faccaoVisivel } from "./faccoes";
import { diaMes } from "./formato";
import { fotoPronta } from "./fotos-cartao";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { JOGOS, buscarJogo } from "./jogos";
import { MARCA_CARTAO } from "./marca";
import { dataDaColeta, rankingDoJogo } from "./ranking";
import type { Jogo, JogoId, LinhaRanking } from "./tipos";
import type { FormatoAbertura } from "./cartoes-config";


/** Ordem das cartas da esquerda para a direita: o WC3 no centro. */
const ORDEM: JogoId[] = ["aom", "aoe2", "wc3", "aoe4", "sc2"];

function lideres() {
  return ORDEM.map((id) => {
    const jogo = buscarJogo(id);
    const l = jogo ? rankingDoJogo(id, "7d")[0] : undefined;
    return jogo && l ? { jogo, l: paraCartao(l) } : null;
  }).filter((x): x is { jogo: Jogo; l: LinhaRanking } => !!x);
}

function fimDaSemana() {
  const ds = JOGOS.map((j) => dataDaColeta(j.id)).filter((d): d is Date => !!d);
  return ds.length ? new Date(Math.max(...ds.map((d) => d.getTime()))) : null;
}

function semanaTexto() {
  const fim = fimDaSemana();
  return fim ? `${diaMes(new Date(fim.getTime() - 7 * 86400000))} a ${diaMes(fim)}` : "";
}

function fontes() {
  const lista = [...new Set(lideres().map(({ jogo }) => fonteDoJogo(jogo.id) ?? jogo.fonte))];
  const fim = fimDaSemana();
  return `Dados: ${lista.join(", ")}${fim ? ` · ${diaMes(fim)}` : ""}`;
}

/** Carta do líder de um jogo: moldura metálica na cor do jogo e selo #1 dourado. */
function CartaLider({ jogo, l, w, h, lado = 0 }: { jogo: Jogo; l: LinhaRanking; w: number; h: number; lado?: number }) {
  const t = tierDaCarta(4, jogo.cor, jogo.corTexto);
  const ouro = tierDaCarta(1, jogo.cor, jogo.corTexto);
  const k = w / 300;
  const borda = Math.round(12 * k);
  const raio = Math.round(30 * k);
  const pad = Math.round(15 * k);
  const fotoUrl = fotoPronta(l.jogador.fotoUrl);
  const retrato = Math.round(w * 0.5);
  const faccao = faccaoVisivel(jogo.id, l.conta.faccaoPrincipal);
  const icone = iconeJogoCartao(jogo.id);
  const nick = l.conta.nickNoJogo;
  return (
    <div style={{ display: "flex", position: "relative", width: w, height: h }}>
      <div
        style={{
          display: "flex",
          width: w,
          height: h,
          padding: borda,
          borderRadius: raio,
          background: metalico(t),
          boxShadow: `0 ${Math.round(18 * k)}px ${Math.round(40 * k)}px rgba(0,0,0,.6), 0 0 ${Math.round(30 * k)}px ${rgba(t.cor, 0.55)}`,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            flex: 1,
            borderRadius: raio - borda,
            border: `${Math.max(2, Math.round(3 * k))}px solid ${rgba(t.escuro, 0.9)}`,
            boxShadow: `inset 0 0 ${Math.round(40 * k)}px ${rgba(t.claro, 0.3)}`,
            background: `linear-gradient(180deg, ${misturar(jogo.cor, ESCURO, 0.4)} 0%, ${ESCURO} 52%, #040a07 100%)`,
            padding: `${pad}px ${pad}px ${Math.round(pad * 1.1)}px`,
            position: "relative",
            overflow: "hidden",
          }}
        >
          {icone ? (
            // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
            <img src={icone} width={w * 0.85} height={w * 0.85} alt="" style={{ position: "absolute", right: -w * 0.3, top: h * 0.36, opacity: 0.08 }} />
          ) : null}
          <div style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                height: 44 * k,
                padding: `0 ${12 * k}px`,
                borderRadius: 11 * k,
                background: `linear-gradient(160deg, ${ouro.claro}, ${ouro.cor})`,
                color: ouro.texto,
                fontFamily: "Barlow",
                fontSize: 34 * k,
                lineHeight: 1,
              }}
            >
              #1
            </div>
            {icone ? (
              // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
              <img src={icone} width={50 * k} height={50 * k} alt="" />
            ) : null}
          </div>
          <div style={{ display: "flex", marginTop: 8 * k, padding: Math.round(5 * k), borderRadius: 22 * k, background: `linear-gradient(160deg, ${t.claro}, ${t.escuro})` }}>
            {fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo ImageResponse
              <img src={fotoUrl} width={retrato} height={retrato} alt="" style={{ borderRadius: 18 * k, objectFit: "cover" }} />
            ) : (
              <div
                style={{
                  display: "flex",
                  width: retrato,
                  height: retrato,
                  borderRadius: 18 * k,
                  background: "linear-gradient(180deg, #1b2b22, #0b1510)",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#6f8579",
                  fontFamily: "Barlow",
                  fontSize: retrato * 0.62,
                }}
              >
                ?
              </div>
            )}
          </div>
          {/* Raça ao lado do nick, só no WC3 e no SC2 (faccaoVisivel). */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 * k, marginTop: 11 * k, maxWidth: w * 0.86 }}>
            {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={34 * k} /> : null}
            <NickComSombra nick={nick} tamanho={caber(nick, w * (faccao ? 0.66 : 0.8), 44 * k)} cor={jogo.cor} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "auto", paddingTop: 6 * k }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 19 * k, color: t.claro, letterSpacing: 3 * k, marginBottom: 3 * k }}>{jogo.rating}</div>
            <RatingBrilhante valor={l.atual.elo} tamanho={72 * k} cor={jogo.cor} alinhar="center" />
          </div>
          {/* (Ideia 9) Tarja com o nome do jogo na base da carta, na cor do jogo. */}
          <div
            style={{
              display: "flex",
              alignSelf: "stretch",
              // Nas cartas das laterais, o nome encosta no lado que a carta vizinha não cobre.
              justifyContent: lado < 0 ? "flex-start" : lado > 0 ? "flex-end" : "center",
              margin: `${10 * k}px ${-pad}px ${-Math.round(pad * 1.1)}px`,
              padding: `${6 * k}px ${14 * k}px`,
              background: jogo.cor,
              color: jogo.corTexto,
              fontFamily: "Barlow",
              // Encolhe o nome para caber inteiro nas cartas menores das pontas.
              fontSize: Math.min(22 * k, (w * 0.7) / (jogo.nome.length * 0.6)),
              letterSpacing: 2 * k,
            }}
          >
            {jogo.nome.toUpperCase()}
          </div>
        </div>
      </div>
      <OrnamentosCantos t={t} tamanho={22 * k} x={borda / 2 + raio * 0.3} y={borda / 2 + raio * 0.3} largura={w - borda - raio * 0.6} altura={h - borda - raio * 0.6} />
    </div>
  );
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
function Leque({ util, ls }: { util: number; ls: { jogo: Jogo; l: LinhaRanking }[] }) {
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
            <CartaLider jogo={jogo} l={l} w={p.w} h={p.h} lado={Math.sign(p.giro)} />
          </div>
        );
      })}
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
  stories: { largura: 1080, altura: 1920, s: 1.2, padding: "130px 50px 110px", px: 50, topo: 18 },
};


/** Capa de abertura do ranking da semana com o #1 de cada jogo. */
export function elementoAbertura(formato: FormatoAbertura): ReactElement {
  const D = DISPOSICAO[formato];
  const { largura, altura, s } = D;
  const util = largura - 2 * D.px;
  const ls = lideres();
  const fim = fimDaSemana();
  const stories = formato === "stories";
  return (
    <div style={{ display: "flex", width: largura, height: altura, position: "relative", fontFamily: "Inter", color: "#fff", background: ESCURO }}>
      <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: largura, height: altura, background: "linear-gradient(160deg, #123a26 0%, #06140c 50%, #020604 100%)" }} />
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
          <div style={{ display: "flex", alignItems: "center", gap: 14 * s }}>
            <LogoMarca tamanho={52 * s} />
            <div style={{ display: "flex", flex: 1, fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 }}>TOP BR</div>
          </div>
          {/* (Ideia 2) "RANKING" gigante e "DA SEMANA" numa faixa amarela levemente inclinada. */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", marginTop: 16 * s }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: stories ? 240 : 190, lineHeight: 0.85, letterSpacing: -2, textShadow: `0 0 ${50 * s}px rgba(255,214,10,.45)` }}>
              RANKING
            </div>
            <div
              style={{
                display: "flex",
                marginTop: 6 * s,
                padding: `${4 * s}px ${22 * s}px`,
                background: AMARELO,
                color: ESCURO,
                fontFamily: "Barlow",
                fontSize: stories ? 80 : 64,
                lineHeight: 1,
                transform: "rotate(-2deg)",
              }}
            >
              DA SEMANA
            </div>
          </div>
          {fim ? <div style={{ display: "flex", fontFamily: "Barlow", fontSize: stories ? 40 : 34, color: CLARO, marginTop: 14 * s }}>{semanaTexto()}</div> : null}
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
              <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 32 * s, color: "#fff" }}>{MARCA_CARTAO}</div>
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
                fontFamily: "Barlow",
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

export function legendaAbertura(): string {
  const ls = lideres();
  if (!ls.length) return "";
  const semana = semanaTexto();
  const lista = ls.map(({ jogo, l }) => `${jogo.sigla}: ${l.conta.nickNoJogo} (${l.atual.elo} de ${jogo.rating})`).join(" · ");
  return `Ranking da semana${semana ? ` (${semana})` : ""}: os líderes do Brasil em ${ls.length} jogos de RTS. ${lista}. ${fontes()}.`;
}
