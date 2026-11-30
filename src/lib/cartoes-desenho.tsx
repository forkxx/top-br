// Cartões para redes sociais: stories 9:16, feed 1:1 e horizontal 16:9 (1920×1080),
// mais o cartão quadrado de destaque do jogador.
// O JSX daqui é desenhado pelo Satori (ImageResponse no build e o gerador do navegador nos
// cartões de jogador), que só entende flexbox e estilos inline, por isso não usa as classes do site.
// Este módulo não lê arquivos nem o módulo de dados: tudo vem de recursos() (recursos-cartao.ts).

import type { ReactElement, ReactNode } from "react";
import { destaquesDoRanking } from "./destaques";
import { corDaFaccao, faccaoVisivel } from "./faccoes";
import { comSinal, diaMes, taxaVitoria } from "./formato";
import { buscarJogo, infoPeriodo, rotuloRating } from "./jogos";
import { LOGO_CHEVRONS, LOGO_SOMBRA, MARCA_CARTAO } from "./marca";
import { ICONES_FACCAO } from "./icones-faccao";
import { recursos } from "./recursos-cartao";
import type { Jogo, JogoId, LinhaRanking, Periodo } from "./tipos";

export * from "./cartoes-config";
import { CARTA, FORMATOS, type FormatoCartao, type ModeloRanking } from "./cartoes-config";
import { misturar, tierDaCarta, type TierCarta } from "./carta";

/**
 * As fontes dos cartões (subconjunto "latin") só desenham o ASCII e o Latin-1 (U+00A0 a U+00FF).
 * Um caractere fora disso (emoji, cirílico, chinês, e até letras latinas estendidas como "ǃ")
 * faz o gerador de imagem tentar outra fonte no build, e isso já derrubou a publicação.
 * Nos cartões, letras com acento fora do Latin-1 viram a letra base ("ğ" vira "g"), algumas
 * têm troca direta ("ł" vira "l", "ǃ" vira "!") e o resto sai do nick.
 */
const FORA_DA_FONTE = /[^\u0020-\u007e\u00a0-\u00ff]/u;
const TROCAS: Record<string, string> = { "ł": "l", "Ł": "L", "đ": "d", "Đ": "D", "ħ": "h", "Ħ": "H", "ı": "i", "ǃ": "!", "ǀ": "|", "œ": "oe", "Œ": "OE" };

function letraNaFonte(c: string) {
  if (!FORA_DA_FONTE.test(c)) return c;
  if (TROCAS[c]) return TROCAS[c];
  const base = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return base && !FORA_DA_FONTE.test(base) ? base : "";
}

export function nickDoCartao(nick: string) {
  const limpo = Array.from(nick, letraNaFonte).join("").replace(/\s+/g, " ").trim();
  return limpo || "Jogador";
}

export function paraCartao(l: LinhaRanking): LinhaRanking {
  const nick = nickDoCartao(l.conta.nickNoJogo);
  return { ...l, conta: { ...l.conta, nickNoJogo: nick }, jogador: { ...l.jogador, nick } };
}

export const ESCURO = "#06140c";
export const AMARELO = "#ffd60a";
export const SOBE = "#5dfc9a";
export const CAI = "#ff8a97";
export const CLARO = "#cfe8d9";

export function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** Tamanho de fonte que faz o nick caber em `largura` (Barlow Condensed ≈ 0,5 em por letra). */
export function caber(texto: string, largura: number, base: number) {
  return Math.min(base, Math.floor(largura / (texto.length * 0.5)));
}

export function Triangulo({ tamanho, cor, paraBaixo }: { tamanho: number; cor: string; paraBaixo?: boolean }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 10 10">
      <path d={paraBaixo ? "M0.5 1.5 L9.5 1.5 L5 9 Z" : "M5 1 L9.5 8.5 L0.5 8.5 Z"} fill={cor} />
    </svg>
  );
}

/** Ícone da marca (chevron triplo com metal e sombra) na assinatura "TOP BR BY FORKXX" dos cartões. */
export function LogoMarca({ tamanho }: { tamanho: number }) {
  const traco = { fill: "none", strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
      <defs>
        {LOGO_CHEVRONS.map((c, i) => (
          <linearGradient key={c.d} id={`logo-metal-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.claro} />
            <stop offset="1" stopColor={c.escuro} />
          </linearGradient>
        ))}
      </defs>
      {LOGO_CHEVRONS.map((c) => (
        <path
          key={`s${c.d}`}
          d={c.d}
          transform={`translate(${LOGO_SOMBRA.dx} ${LOGO_SOMBRA.dy})`}
          stroke={LOGO_SOMBRA.cor}
          {...traco}
        />
      ))}
      {LOGO_CHEVRONS.map((c, i) => (
        <path key={c.d} d={c.d} stroke={`url(#logo-metal-${i})`} {...traco} />
      ))}
    </svg>
  );
}

/** Avatar do cartão: foto quando houver (já conferida em fotos-cartao.ts), senão o ícone de interrogação. */
// Cores do gradiente do Instagram (laranja, rosa, roxo), usadas no espaço de marcar jogadores.
const IG_LARANJA = "#fa7e1e";
const IG_ROSA = "#d62976";
const IG_ROXO = "#962fbf";
/** Tamanho padrão da pílula de marcar nas linhas da lista do stories (px, antes da escala). */
const PILULA_LISTA = { largura: 220, altura: 38 };

/**
 * Pílula com contorno no gradiente do Instagram, onde o Max cola o sticker de menção (@) no stories.
 * O Satori não desenha borda em gradiente e o interior precisa ficar transparente (por cima do vidro
 * fosco), então a pílula é montada em três partes: a ponta esquerda (arco laranja), o meio (dois
 * filetes em gradiente, em cima e embaixo) e a ponta direita (arco roxo). O meio estica, então a
 * largura pode ser fixa ou vir do flex.
 */
export function EspacoMarcar({ altura, traco, largura, estilo }: { altura: number; traco: number; largura?: number; estilo?: Record<string, unknown> }) {
  const r = altura / 2;
  const meio = traco / 2;
  const arco = (cor: string, esquerda: boolean) => (
    <svg width={r} height={altura} viewBox={`0 0 ${r} ${altura}`} style={{ flexShrink: 0 }}>
      <path
        d={
          esquerda
            ? `M ${r} ${meio} A ${r - meio} ${r - meio} 0 0 0 ${r} ${altura - meio}`
            : `M 0 ${meio} A ${r - meio} ${r - meio} 0 0 1 0 ${altura - meio}`
        }
        fill="none"
        stroke={cor}
        strokeWidth={traco}
      />
    </svg>
  );
  const filete = { display: "flex", height: traco, background: `linear-gradient(90deg, ${IG_LARANJA} 0%, ${IG_ROSA} 50%, ${IG_ROXO} 100%)` };
  return (
    <div style={{ display: "flex", height: altura, ...(largura ? { width: largura } : {}), ...estilo }}>
      {arco(IG_LARANJA, true)}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flexGrow: 1, flexShrink: 1, flexBasis: 0, position: "relative" }}>
        <div style={filete} />
        <div
          style={{
            display: "flex",
            position: "absolute",
            left: altura * 0.08,
            top: 0,
            bottom: 0,
            alignItems: "center",
            fontFamily: "Inter",
            fontWeight: 500,
            fontSize: altura * 0.5,
            lineHeight: 1,
            color: "rgba(255,255,255,.35)",
          }}
        >
          @
        </div>
        <div style={filete} />
      </div>
      {arco(IG_ROXO, false)}
    </div>
  );
}

/**
 * Raça que vai no lugar da foto: no StarCraft II, quem não tem foto ganha o ícone da raça como
 * destaque (no avatar, no retrato da carta e na capa), e o ícone pequeno ao lado do nick sai para
 * não repetir. Nos outros jogos (e para quem tem foto) devolve "", e o "?" continua.
 */
export function racaNoAvatar(l: LinhaRanking): string {
  if (l.conta.jogoId !== "sc2" || recursos().foto(l.jogador.fotoUrl)) return "";
  return faccaoVisivel(l.conta.jogoId, l.conta.faccaoPrincipal);
}

/** Raça a mostrar ao lado do nick: some quando ela já está no avatar (racaNoAvatar). */
export function racaAoLadoDoNick(l: LinhaRanking): string {
  return racaNoAvatar(l) ? "" : l.conta.faccaoPrincipal;
}

/** Conteúdo do retrato sem foto: o ícone da raça (SC2, ver racaNoAvatar) ou o "?". */
export function SemFoto({ jogoId, raca, tamanho }: { jogoId: JogoId; raca: string; tamanho: number }) {
  if (raca) return <IconeFaccaoCartao jogoId={jogoId} faccao={raca} tamanho={Math.round(tamanho * 0.74)} />;
  return <>{"?"}</>;
}

export function AvatarCartao({
  fotoUrl: url,
  tamanho,
  uf,
  linha,
}: {
  nome: string;
  fotoUrl: string | null;
  tamanho: number;
  uf?: string;
  /** Linha do jogador: no SC2, sem foto, o avatar mostra a raça (racaNoAvatar). */
  linha?: LinhaRanking;
}) {
  const fotoUrl = recursos().foto(url);
  const raca = linha ? racaNoAvatar(linha) : "";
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
          {raca ? <IconeFaccaoCartao jogoId={linha!.conta.jogoId} faccao={raca} tamanho={Math.round(tamanho * 0.74)} /> : "?"}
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
export function IconeFaccaoCartao({ jogoId, faccao, tamanho }: { jogoId: JogoId; faccao: string; tamanho: number }) {
  const img = recursos().iconeFaccao(jogoId, faccao);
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

/** Ícone da raça antes do nick no cartão (só WC3 e SC2); nos outros jogos devolve só o nick. */
function NickComRaca({
  jogoId,
  faccao: bruta,
  tamanho,
  estilo = {},
  children,
}: {
  jogoId: JogoId;
  faccao: string;
  tamanho: number;
  estilo?: Record<string, number | string>;
  children: ReactNode;
}) {
  const faccao = faccaoVisivel(jogoId, bruta);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: faccao ? Math.round(tamanho * 0.22) : 0, ...estilo }}>
      {faccao ? <IconeFaccaoCartao jogoId={jogoId} faccao={faccao} tamanho={Math.round(tamanho * 0.95)} /> : null}
      {children}
    </div>
  );
}

/** Largura que sobra para o nick quando o ícone da raça vai antes dele. */
function larguraNick(jogoId: JogoId, faccao: string, largura: number, base: number) {
  return faccaoVisivel(jogoId, faccao) ? largura - base * 1.17 : largura;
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

/** Folga lateral, em px na escala 1, entre a borda do painel de vidro e o conteúdo da linha. */
export const VIDRO_PX = 16;

/**
 * Painel de vidro fosco de uma linha do ranking. O Satori não tem backdrop-filter, então o vidro é
 * imitado só com camadas baratas (sem desfoque nem sombra): um véu branco translúcido em degradê,
 * mais leitoso à esquerda, um reflexo fino no topo e uma borda clara. O fundo do jogo, que já vem
 * desfocado, aparece através dele. O véu é leve para o texto branco manter o contraste.
 */
export function estiloVidro(s: number, largura: number) {
  return {
    width: largura,
    padding: `${4 * s}px ${VIDRO_PX * s}px`,
    borderRadius: 16 * s,
    border: `${Math.max(1, 1.5 * s)}px solid rgba(255,255,255,0.2)`,
    backgroundColor: "rgba(255,255,255,0.06)",
    backgroundImage: [
      // Reflexo: faixa clara colada ao topo do painel.
      "linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 38%)",
      // Fosco: véu leitoso que se dissolve para a direita.
      "linear-gradient(100deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.03) 55%, rgba(255,255,255,0.07) 100%)",
    ].join(", "),
  };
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
  compacto = false,
  vidro = false,
  lado,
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
  /** Linhas mais justas (colunas lado a lado): o nick encolhe para caber inteiro. */
  compacto?: boolean;
  /** Cada linha vira um painel de vidro fosco translúcido sobre o fundo (cartões do top 15). */
  vidro?: boolean;
  /** O que vai no lugar da seta de variação (no top 15 internacional, a bandeira do país). */
  lado?: (l: LinhaRanking, tamanho: number) => ReactNode;
}) {
  if (colunas > 1) {
    const vao = 40 * s;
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
            compacto
            vidro={vidro}
            lado={lado}
          />
        ))}
      </div>
    );
  }
  return (
    // No vidro, os painéis já separam as linhas: o vão entre elas fica fixo e pequeno, e os números
    // ganham altura de linha 1, para a lista ocupar o mesmo espaço de antes mesmo com a borda.
    <div style={{ display: "flex", flexDirection: "column", gap: vidro ? 6 * s : 10 * s * espaco, width: largura }}>
      {linhas.map((l) => {
        const serie = recursos().serie(l.conta.id, l.conta.jogoId, periodo, 24);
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
          : vidro
            ? estiloVidro(s, largura)
            : { width: largura };
        const faccao = faccaoVisivel(l.conta.jogoId, racaAoLadoDoNick(l));
        // Modo compacto: colunas mais estreitas e o nick encolhe (Inter ≈ 0,6 em por letra, com folga) até caber.
        const c = compacto
          ? { gap: 10, pos: 44, elo: 84, seta: 66 }
          : { gap: 16, pos: 52, elo: 96, seta: 78 };
        const sobraNick = largura - (vidro ? 2 * VIDRO_PX * s : 0) - (c.pos + 48 + c.elo + c.seta + (faccao ? 50 : 0) + c.gap * 4 + (grafico ? 96 + 16 : 0)) * s;
        // No stories, a pílula de marcar tem largura fixa (PILULA_LISTA) e o nick encolhe para caber ao lado dela.
        const sobraComPilula = marcar ? sobraNick - (PILULA_LISTA.largura + c.gap) * s : sobraNick;
        const fonteNick =
          compacto || marcar ? Math.min(32 * s, Math.floor(sobraComPilula / (l.conta.nickNoJogo.length * 0.6))) : 32 * s;
        return (
          <div key={l.conta.id} style={{ display: "flex", alignItems: "center", gap: c.gap * s, fontSize: 32 * s, ...(vidro ? { lineHeight: 1 } : {}), ...brilho }}>
            <div style={{ display: "flex", width: c.pos * s, fontFamily: "Barlow", fontSize: 46 * s, color: AMARELO }}>
              {l.atual.posicaoBR}
            </div>
            <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={48 * s} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10 * s,
                // No stories, o nick fica do tamanho natural e a pílula de largura fixa encosta no gráfico.
                ...(marcar ? { flexGrow: 0, flexShrink: 1, flexBasis: "auto" } : { flexGrow: 1, flexShrink: 1, flexBasis: 0 }),
                overflow: "hidden",
              }}
            >
              {faccao ? <IconeFaccaoCartao jogoId={l.conta.jogoId} faccao={faccao} tamanho={40 * s} /> : null}
              <div style={{ display: "flex", fontWeight: 500, fontSize: fonteNick, overflow: "hidden", whiteSpace: "nowrap" }}>{l.conta.nickNoJogo}</div>
            </div>
            {marcar ? (
              <EspacoMarcar
                altura={PILULA_LISTA.altura * s}
                traco={Math.max(2, 3 * s)}
                largura={PILULA_LISTA.largura * s}
                estilo={{ flexShrink: 0, marginLeft: "auto" }}
              />
            ) : null}
            {grafico ? <MiniGrafico pontos={serie} largura={96 * s} altura={34 * s} cor={subiu ? SOBE : CAI} /> : null}
            <div style={{ display: "flex", width: c.elo * s, justifyContent: "flex-end", fontFamily: "Barlow", fontSize: 42 * s }}>
              {l.atual.elo}
            </div>
            <div style={{ display: "flex", width: c.seta * s, justifyContent: "flex-end" }}>
              {lado ? lado(l, 30 * s) : <Seta linha={l} tamanho={30 * s} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Medidas do pódio do top 3 em cada formato. */
interface MedidasPodio {
  largura: number;
  /** Escala geral (avatar, nick, ELO). */
  s: number;
  /** Altura do degrau do 1º lugar; o 2º e o 3º são frações dela. */
  degrau: number;
  /** Tracejado para o @ embaixo do nick (stories). */
  marcar?: boolean;
  /** O que vai no lugar da seta de variação, ao lado do ELO (top 15 internacional: a bandeira). */
  lado?: (l: LinhaRanking, tamanho: number) => ReactNode;
}

/**
 * Pódio do top 3: o 1º no centro e mais alto, o 2º à esquerda e o 3º à direita, cada um com
 * avatar, nick, ELO e variação sobre um degrau em ouro, prata ou bronze. O líder ganha um halo
 * na cor do jogo misturada com dourado.
 */
function PodioCartao({ linhas, jogo, m }: { linhas: LinhaRanking[]; jogo: Jogo; m: MedidasPodio }) {
  const { s, largura } = m;
  const vao = 18 * s;
  const coluna = Math.floor((largura - 2 * vao) / 3);
  const ordem = [linhas[1], linhas[0], linhas[2]].filter(Boolean);
  const fracao: Record<number, number> = { 1: 1, 2: 0.68, 3: 0.5 };
  // Halo do líder (na cor do jogo puxada para o dourado), desenhado no fundo do pódio inteiro.
  // A folga no topo deixa o halo sumir antes da borda, sem corte reto.
  const folga = 46 * s;
  const centroY = folga + 64 * s + 5 * s;
  const halo = haloRadial(misturar(jogo.cor, "#ffd60a", 0.35), Math.min(largura / 2, 300 * s), centroY, centroY, 0.75);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: vao, width: largura, paddingTop: folga, backgroundImage: halo }}>
      {ordem.map((l) => {
        const pos = l.atual.posicaoBR;
        const primeiro = pos === 1;
        const tier = tierDaCarta(pos, jogo.cor, jogo.corTexto);
        const av = (primeiro ? 128 : 100) * s;
        const altDegrau = Math.round(m.degrau * (fracao[pos] ?? 0.5));
        const faccao = faccaoVisivel(l.conta.jogoId, racaAoLadoDoNick(l));
        const larguraNick = coluna - (faccao ? 44 * s : 0) - 8 * s;
        return (
          <div
            key={l.conta.id}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              width: coluna,
              position: "relative",
            }}
          >
            <div
              style={{
                display: "flex",
                padding: Math.max(3, 5 * s),
                borderRadius: av,
                background: `linear-gradient(160deg, ${tier.claro}, ${tier.escuro})`,
                // Brilho do líder: dourado colado ao avatar e um halo largo na cor do jogo.
                boxShadow: primeiro ? `0 0 ${32 * s}px ${rgba("#ffd60a", 0.6)}` : "none",
              }}
            >
              <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={av} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 * s, marginTop: 12 * s, maxWidth: coluna }}>
              {faccao ? <IconeFaccaoCartao jogoId={l.conta.jogoId} faccao={faccao} tamanho={36 * s} /> : null}
              <div
                style={{
                  display: "flex",
                  fontFamily: "Barlow",
                  fontSize: caber(l.conta.nickNoJogo, larguraNick, (primeiro ? 50 : 42) * s),
                  lineHeight: 1,
                  whiteSpace: "nowrap",
                  color: primeiro ? AMARELO : "#fff",
                }}
              >
                {l.conta.nickNoJogo}
              </div>
            </div>
            {m.marcar ? (
              <EspacoMarcar
                altura={34 * s}
                traco={Math.max(2, 3 * s)}
                largura={Math.min(coluna - 20 * s, 220 * s)}
                estilo={{ marginTop: 10 * s }}
              />
            ) : null}
            <div style={{ display: "flex", alignItems: "center", gap: 14 * s, marginTop: 8 * s, marginBottom: 12 * s }}>
              <div style={{ display: "flex", fontFamily: "Barlow", fontSize: (primeiro ? 44 : 38) * s, lineHeight: 1 }}>{l.atual.elo}</div>
              {m.lado ? m.lado(l, 26 * s) : <Seta linha={l} tamanho={26 * s} />}
            </div>
            <div
              style={{
                display: "flex",
                width: coluna,
                height: altDegrau,
                justifyContent: "center",
                alignItems: "flex-start",
                paddingTop: 6 * s,
                borderRadius: `${14 * s}px ${14 * s}px 0 0`,
                background: `linear-gradient(180deg, ${rgba(tier.cor, 0.95)} 0%, ${rgba(tier.escuro, 0.75)} 100%)`,
                borderTop: `${Math.max(2, 4 * s)}px solid ${tier.claro}`,
                color: tier.texto,
                fontFamily: "Barlow",
                fontSize: Math.min(altDegrau * 0.82, (primeiro ? 96 : 76) * s),
                lineHeight: 1,
              }}
            >
              {`${pos}`}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Lider({ l, s, texto, largura }: { l: LinhaRanking; s: number; texto: string; largura: number }) {
  const cor = buscarJogo(l.conta.jogoId)?.cor ?? AMARELO;
  const tam = 170 * s;
  const folga = 70 * s;
  const tamNick = caber(l.conta.nickNoJogo, larguraNick(l.conta.jogoId, racaAoLadoDoNick(l), largura - 202 * s, 120 * s), 120 * s);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 32 * s }}>
      {/* Halo na cor do jogo atrás do líder; a margem negativa mantém o lugar do avatar. */}
      <div
        style={{
          display: "flex",
          padding: folga,
          margin: -folga,
          backgroundImage: haloRadial(misturar(cor, "#ffd60a", 0.35), tam / 2 + folga, tam / 2 + folga, tam / 2 + folga, 0.75),
        }}
      >
        <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} uf={l.jogador.uf} tamanho={tam} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", width: largura - 202 * s }}>
        <NickComRaca jogoId={l.conta.jogoId} faccao={racaAoLadoDoNick(l)} tamanho={tamNick}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: tamNick, lineHeight: 1, color: AMARELO }}>{l.conta.nickNoJogo}</div>
        </NickComRaca>
        <div style={{ display: "flex", alignItems: "center", gap: 18 * s, fontSize: 38 * s, marginTop: 14 * s }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 64 * s }}>{`${l.atual.elo}`}</div>
          <div style={{ display: "flex" }}>{`de ${rotuloRating(l.conta.jogoId)}`}</div>
        </div>
        <div style={{ display: "flex", fontSize: 30 * s, marginTop: 10 * s, color: CLARO }}>{texto}</div>
      </div>
    </div>
  );
}

/**
 * Fundo abstrato do jogo: gradiente escuro, manchas e facetas na cor do jogo, o ícone do jogo
 * enorme, desfocado e apagado como marca d'água, e um granulado leve. Não usa arte oficial dos
 * jogos (não há permissão clara para isso). O desfoque e o granulado são filtros de SVG, que o
 * gerador de imagem desenha como uma camada só.
 */
export function svgFundoJogo(jogo: Jogo, largura: number, altura: number) {
  const icone = recursos().iconeJogo(jogo.id);
  const m = Math.max(largura, altura);
  const lado = Math.round(Math.min(largura, altura) * 1.05);
  // Marca d'água: encostada à direita, um pouco para fora do cartão.
  const ix = largura - lado * 0.72;
  const iy = altura > largura ? altura * 0.34 : (altura - lado) / 2 + altura * 0.06;
  const cor = jogo.cor;
  const claro = misturar(cor, "#ffffff", 0.35);
  const svg = (
    <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`}>
      <defs>
        <filter id="desfoque" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={m * 0.007} />
        </filter>
        <filter id="desfoqueForte" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={m * 0.045} />
        </filter>
        <filter id="grao" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
          <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.55 0" />
        </filter>
      </defs>
      <g filter="url(#desfoqueForte)">
        <polygon points={`${largura * 0.55},0 ${largura},0 ${largura},${altura * 0.42}`} fill={cor} fillOpacity="0.28" />
        <polygon points={`0,${altura * 0.78} ${largura * 0.42},${altura} 0,${altura}`} fill={cor} fillOpacity="0.32" />
        <circle cx={largura * 0.92} cy={altura * 0.96} r={m * 0.32} fill={cor} fillOpacity="0.3" />
      </g>
      <g filter="url(#desfoque)" opacity="0.5">
        <polygon
          points={`${largura * 0.62},${altura * 0.08} ${largura * 1.02},${altura * 0.3} ${largura * 0.9},${altura * 0.62}`}
          fill={claro}
          fillOpacity="0.1"
        />
        <polygon
          points={`${largura * 0.08},${altura * 0.55} ${largura * 0.3},${altura * 0.72} ${largura * 0.02},${altura * 0.95}`}
          fill={claro}
          fillOpacity="0.08"
        />
      </g>
      {icone ? (
        <image href={icone} x={ix} y={iy} width={lado} height={lado} opacity="0.11" filter="url(#desfoque)" preserveAspectRatio="xMidYMid meet" />
      ) : null}
      <rect x="0" y="0" width={largura} height={altura} filter="url(#grao)" opacity="0.07" />
    </svg>
  );
  return svg;
}

// Sombras desfocadas e filtros de SVG (o desfoque e o granulado do fundo, o brilho e a sombra da
// moldura colecionável) são a parte mais cara de cada PNG. Essas camadas só dependem do jogo, do
// tamanho e do nível da moldura, então cada uma é desenhada uma vez por build (em cada processo) e
// reaproveitada como imagem em todos os cartões iguais. O resultado na tela é o mesmo.
const camadasProntas = new Map<string, string>();
const camadasEmPreparo = new Map<string, Promise<void>>();

/** Desenha um elemento num PNG de `largura`×`altura` e devolve como data URI (ImageResponse no build, Satori + navegador no gerador). */
export type Renderizador = (elemento: ReactElement, largura: number, altura: number) => Promise<string>;

export function prepararCamadaCom(renderizar: Renderizador, chave: string, largura: number, altura: number, montar: () => ReactElement) {
  let p = camadasEmPreparo.get(chave);
  if (!p) {
    p = (async () => {
      try {
        camadasProntas.set(chave, await renderizar(montar(), largura, altura));
      } catch {
        // Sem a imagem pronta, o cartão segue desenhando a camada direto, como antes.
      }
    })();
    camadasEmPreparo.set(chave, p);
  }
  return p;
}

/** Camada fixa de `largura`×`altura` (posicionada por `estilo`): a imagem pronta, ou o desenho direto se ela não existir. */
function CamadaFixa({
  chave,
  largura,
  altura,
  montar,
  estilo = {},
}: {
  chave: string;
  largura: number;
  altura: number;
  montar: () => ReactElement;
  estilo?: Record<string, number | string>;
}) {
  const pronta = camadasProntas.get(chave);
  return (
    <div style={{ display: "flex", width: largura, height: altura, ...estilo }}>
      {pronta ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
        <img src={pronta} width={largura} height={altura} alt="" />
      ) : (
        montar()
      )}
    </div>
  );
}

export const chaveFundo = (jogo: Jogo, largura: number, altura: number) => `fundo|${jogo.id}|${largura}|${altura}`;

function FundoJogo({ jogo, largura, altura }: { jogo: Jogo; largura: number; altura: number }) {
  const cor = jogo.cor;
  const m = Math.max(largura, altura);
  const svg = <CamadaFixa chave={chaveFundo(jogo, largura, altura)} largura={largura} altura={altura} montar={() => svgFundoJogo(jogo, largura, altura)} />;
  return (
    <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: largura, height: altura }}>
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width: largura,
          height: altura,
          background: `linear-gradient(160deg, ${misturar(cor, ESCURO, 0.78)} 0%, ${ESCURO} 48%, ${misturar(cor, "#020604", 0.82)} 100%)`,
        }}
      />
      <div style={{ display: "flex", position: "absolute", top: 0, left: 0 }}>{svg}</div>
      {/* Brilho na cor do jogo: mais forte no canto superior, atrás do título. */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width: largura,
          height: altura,
          backgroundImage: `radial-gradient(ellipse ${m * 0.62}px ${m * 0.42}px at 8% 4%, ${rgba(cor, 0.62)} 0%, ${rgba(cor, 0.22)} 45%, ${rgba(cor, 0)} 100%)`,
        }}
      />
      {/* Escurece o miolo para o texto não perder contraste. */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          left: 0,
          width: largura,
          height: altura,
          backgroundImage: `radial-gradient(ellipse ${largura * 0.7}px ${altura * 0.6}px at 50% 58%, rgba(3,8,6,0.42) 0%, rgba(3,8,6,0) 100%)`,
        }}
      />
    </div>
  );
}

/** Halo suave em gradiente radial: elipse de raios (rx, ry) centrada na horizontal, a `y` px do topo. */
function haloRadial(cor: string, rx: number, ry: number, y: number, forca: number) {
  return `radial-gradient(ellipse ${Math.round(rx)}px ${Math.round(ry)}px at 50% ${Math.round(y)}px, ${rgba(cor, forca)} 0%, ${rgba(cor, forca * 0.4)} 45%, ${rgba(cor, 0)} 100%)`;
}

export function Moldura({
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
        background: ESCURO,
        color: "#fff",
        fontFamily: "Inter",
        position: "relative",
      }}
    >
      <FundoJogo jogo={jogo} largura={largura} altura={altura} />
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
          <LogoMarca tamanho={36 * s} />
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 32 * s, color: "#fff" }}>
            {MARCA_CARTAO}
          </div>
        </div>
        <div style={{ display: "flex" }}>{rodapeDireita}</div>
      </div>
    </div>
  );
}

export function Cabeca({ jogo, s, direita, rotulo = "RANKING BR" }: { jogo: Jogo; s: number; direita?: string; rotulo?: string }) {
  const icone = recursos().iconeJogo(jogo.id);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 * s }}>
      {icone ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
        <img src={icone} width={84 * s} height={84 * s} alt="" style={{ width: 84 * s, height: 84 * s, margin: `${-18 * s}px 0` }} />
      ) : null}
      <div style={{ display: "flex", flex: 1, fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 }}>
        {`${jogo.nome.toUpperCase()} · ${rotulo}`}
      </div>
      {direita ? <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 30 * s, color: CLARO }}>{direita}</div> : null}
    </div>
  );
}

export function rodapeTexto(jogo: Jogo) {
  const data = recursos().dataColeta(jogo.id);
  return `Dados: ${recursos().fonte(jogo.id) ?? jogo.fonte}${data ? ` · ${diaMes(data)}` : ""}`;
}

/** " · #812 no mundo", ou nada quando a fonte não informa a posição mundial. */
function noMundo(l: LinhaRanking) {
  return l.atual.posicaoMundial ? ` · #${l.atual.posicaoMundial} no mundo` : "";
}

/** Cartão para um jogo que ainda não tem coleta. */
export function cartaoSemDados(jogo: Jogo, largura: number, altura: number, opcoes: { rotuloCabeca?: string; rodape?: string; texto?: string } = {}) {
  return (
    <Moldura jogo={jogo} largura={largura} altura={altura} padding="72px" s={1} rodapeDireita={opcoes.rodape ?? rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={1} rotulo={opcoes.rotuloCabeca} />
      <div style={{ display: "flex", flex: 1, alignItems: "center", fontFamily: "Barlow", fontSize: 96, lineHeight: 1 }}>
        {opcoes.texto ?? "Sem dados ainda"}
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
  /** Quantas linhas extras nos cartões de quem subiu ou caiu. */
  nOutros: number;
  /** Fração da largura útil para a lista, no formato horizontal. */
  fracaoLista: number;
  /** Mostra o mini gráfico nas linhas da lista. */
  grafico: boolean;
  /** Tracejado em cada linha da lista para marcar (@) os jogadores. Só no stories. */
  marcar: boolean;
}

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  feed: {
    paisagem: false, s: 1, sl: 0.9, padding: "56px 72px 44px", px: 72, tamanhoTitulo: 84, nOutros: 2, fracaoLista: 1, grafico: true,
    marcar: false,
  },
  stories: {
    paisagem: false, s: 1.25, sl: 1.3, padding: "130px 80px 110px", px: 80, tamanhoTitulo: 124, nOutros: 4, fracaoLista: 1, grafico: true,
    marcar: true,
  },
  horizontal: {
    paisagem: true, s: 1.1, sl: 1.02, padding: "72px 96px 56px", px: 96, tamanhoTitulo: 150, nOutros: 5, fracaoLista: 0.56, grafico: true,
    marcar: false,
  },
};

/** Cartão do top 15: pódio do top 3 e a lista do 4º ao 15º. */
interface DisposicaoTop {
  titulo: number;
  podio: { s: number; degrau: number };
  lista: { sl: number; colunas: number; espaco: number; grafico: boolean };
  /** Pódio à esquerda e lista à direita (formatos deitados). */
  lado: boolean;
  /** Fração da largura útil para o pódio, quando `lado`. */
  fracaoPodio: number;
}

const DISPOSICAO_TOP: Record<FormatoCartao, DisposicaoTop> = {
  feed: { titulo: 64, podio: { s: 0.88, degrau: 112 }, lista: { sl: 0.86, colunas: 2, espaco: 0.62, grafico: false }, lado: false, fracaoPodio: 1 },
  stories: { titulo: 104, podio: { s: 1.12, degrau: 168 }, lista: { sl: 1.0, colunas: 1, espaco: 0.72, grafico: false }, lado: false, fracaoPodio: 1 },
  horizontal: { titulo: 100, podio: { s: 1.3, degrau: 250 }, lista: { sl: 0.94, colunas: 1, espaco: 0.95, grafico: false }, lado: true, fracaoPodio: 0.46 },
};

export function tituloCartao(texto: string, tamanho: number, jogo: Jogo, margem: string) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Barlow",
        fontSize: tamanho,
        lineHeight: 0.95,
        margin: margem,
        // Brilho na cor do jogo atrás do título.
        textShadow: `0 0 ${Math.round(tamanho * 0.45)}px ${rgba(misturar(jogo.cor, "#ffffff", 0.2), 0.75)}`,
      }}
    >
      {texto}
    </div>
  );
}

/** Trocas do cartão do top 15 para outras listas (o top 15 internacional). */
export interface OpcoesTop {
  titulo?: string;
  /** Texto depois do nome do jogo no cabeçalho (padrão "RANKING BR"). */
  rotuloCabeca?: string;
  /** Texto à direita do cabeçalho (padrão: o período). */
  direita?: string;
  rodape?: string;
  /** No lugar da seta de variação de cada jogador. */
  lado?: (l: LinhaRanking, tamanho: number) => ReactNode;
}

export function cartaoTop(jogo: Jogo, linhas: LinhaRanking[], periodo: Periodo, formato: FormatoCartao, opcoes: OpcoesTop = {}) {
  const info = infoPeriodo(periodo);
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const T = DISPOSICAO_TOP[formato];
  const { s } = D;
  const util = dim.largura - 2 * D.px;
  const vao = 60 * s;
  const larguraPodio = T.lado ? Math.floor((util - vao) * T.fracaoPodio) : Math.min(util, Math.round(860 * T.podio.s));
  const larguraLista = T.lado ? util - vao - larguraPodio : util;
  const titulo = tituloCartao(opcoes.titulo ?? `Top Ranked ${info.curto}`, T.titulo, jogo, `${16 * s}px 0 ${T.lado ? 34 : 22}px`);
  const podio = (
    <PodioCartao
      linhas={linhas.slice(0, 3)}
      jogo={jogo}
      m={{ largura: larguraPodio, s: T.podio.s, degrau: T.podio.degrau, marcar: D.marcar, lado: opcoes.lado }}
    />
  );
  const resto = linhas.slice(3, 15);
  const lista = resto.length ? (
    <ListaCurta
      linhas={resto}
      s={T.lista.sl}
      periodo={periodo}
      largura={larguraLista}
      grafico={T.lista.grafico}
      colunas={T.lista.colunas}
      espaco={T.lista.espaco}
      marcar={D.marcar}
      vidro
      lado={opcoes.lado}
    />
  ) : null;
  return (
    <Moldura jogo={jogo} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={opcoes.rodape ?? rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita={opcoes.direita ?? info.rotulo.toUpperCase()} rotulo={opcoes.rotuloCabeca} />
      {T.lado ? (
        <div style={{ display: "flex", flex: 1, gap: vao, alignItems: "stretch" }}>
          <div style={{ display: "flex", flexDirection: "column", width: larguraPodio }}>
            {titulo}
            <div style={{ display: "flex", flex: 1, alignItems: "flex-end" }}>{podio}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", width: larguraLista, justifyContent: "center" }}>{lista}</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {titulo}
          <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: (formato === "stories" ? 24 : 28) * s }}>
            <div style={{ display: "flex", justifyContent: "center", borderBottom: "2px solid rgba(255,255,255,.14)" }}>{podio}</div>
            {lista}
          </div>
        </div>
      )}
    </Moldura>
  );
}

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
  const linhas = recursos().ranking(jogoId, periodo).map(paraCartao);
  const destaques = destaquesDoRanking(linhas);
  const info = infoPeriodo(periodo);
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s, sl } = D;
  if (linhas.length === 0) return cartaoSemDados(jogo, dim.largura, dim.altura);
  if (modelo === "top10") return cartaoTop(jogo, linhas, periodo, formato);

  const util = dim.largura - 2 * D.px;
  const larguraLista = D.paisagem ? Math.floor((util - 60 * s) * D.fracaoLista) : util;
  const larguraHeroi = D.paisagem ? util - 60 * s - larguraLista : util;
  let titulo = "";
  let heroi: ReactNode = null;
  let lista: { rotulo?: string; linhas: LinhaRanking[] } | null = null;

  // Quem subiu e quem caiu têm cartão próprio (cartoes-variacao.tsx); aqui fica o líder.
  {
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

  const empilhado = !D.paisagem;
  const larguraBloco = empilhado ? util : larguraLista;
  const escalaLista = D.paisagem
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
        marcar={D.marcar}
      />
    </div>
  ) : null;

  const tituloEl = tituloCartao(titulo, D.tamanhoTitulo, jogo, `${22 * s}px 0 ${30 * s}px`);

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
              justifyContent: formato === "stories" ? "center" : "flex-start",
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

function linhaDoJogador(jogoId: JogoId, periodo: Periodo, slug: string) {
  return recursos().ranking(jogoId, periodo).find((l) => l.jogador.slug === slug) ?? null;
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

/** (Ideia 3) Brilho na cor do jogo atrás do rating grande: um halo radial e um leve brilho no próprio número. */
export function RatingBrilhante({ valor, tamanho, cor, alinhar = "flex-start" }: { valor: number; tamanho: number; cor: string; alinhar?: "flex-start" | "center" }) {
  const halo = tamanho * 2.2;
  return (
    <div style={{ display: "flex", position: "relative", justifyContent: alinhar }}>
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: alinhar === "center" ? "50%" : -tamanho * 0.35,
          top: "50%",
          width: halo * 1.4,
          height: halo,
          marginLeft: alinhar === "center" ? -halo * 0.7 : 0,
          marginTop: -halo / 2,
          background: `radial-gradient(ellipse at center, ${rgba(cor, 0.75)} 0%, ${rgba(cor, 0.32)} 35%, ${rgba(cor, 0)} 68%)`,
        }}
      />
      <div
        style={{
          display: "flex",
          fontFamily: "Barlow",
          fontSize: tamanho,
          lineHeight: 0.86,
          color: "#fff",
          textShadow: `0 0 ${tamanho * 0.12}px ${rgba(cor, 0.95)}, 0 0 ${tamanho * 0.3}px ${rgba(cor, 0.6)}`,
        }}
      >
        {`${valor}`}
      </div>
    </div>
  );
}

/**
 * Nick com sombra longa nos cartões individuais: cópias do texto deslocadas em diagonal, primeiro na
 * cor do jogo (clareada) e depois uma escura. O Satori não desenha text-shadow múltiplo, por isso as
 * camadas são cópias posicionadas atrás do texto.
 */
export function NickComSombra({ nick, tamanho, cor, estilo = {} }: { nick: string; tamanho: number; cor: string; estilo?: Record<string, number | string> }) {
  const p = Math.max(3, Math.round(tamanho * 0.04));
  const camadas: [number, string][] = [
    [p * 2, "rgba(0,0,0,.45)"],
    [p, misturar(cor, "#ffffff", 0.25)],
  ];
  const base = { display: "flex", fontFamily: "Barlow", fontSize: tamanho, lineHeight: 1, whiteSpace: "nowrap" as const };
  return (
    <div style={{ display: "flex", position: "relative", ...estilo }}>
      {camadas.map(([d, c]) => (
        <div key={d} style={{ ...base, position: "absolute", left: d, top: d, color: c }}>
          {nick}
        </div>
      ))}
      <div style={{ ...base, position: "relative", color: "#fff" }}>{nick}</div>
    </div>
  );
}

/** (Ideia 10) Ícone da raça grande e translúcido ao fundo. Só no WC3 e no SC2 (faccaoVisivel); nos outros jogos não aparece nada. */
function MarcaDaguaFaccao({ jogoId, faccao, tamanho, estilo }: { jogoId: JogoId; faccao: string; tamanho: number; estilo: Record<string, number | string> }) {
  const f = faccaoVisivel(jogoId, faccao);
  const img = f ? recursos().iconeFaccao(jogoId, f) : null;
  if (!img) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
    <img src={img} width={tamanho} height={tamanho} alt="" style={{ position: "absolute", width: tamanho, height: tamanho, opacity: 0.16, ...estilo }} />
  );
}

/** true quando a coleta guardou vitórias ou derrotas para a conta (sem isso a grade de estatísticas some). */
function temPartidas(l: LinhaRanking) {
  return l.atual.vitorias + l.atual.derrotas > 0;
}

/** (Ideia 12) Grade de quadradinhos: vitórias, derrotas, taxa de vitória e partidas, com os números da coleta. */
function GradeEstatisticas({ l, s, cor, colunas = 4, largura }: { l: LinhaRanking; s: number; cor: string; colunas?: 2 | 4; largura: number }) {
  if (!temPartidas(l)) return null;
  const { vitorias: v, derrotas: d } = l.atual;
  const itens: [string, string, string][] = [
    [`${v}`, "VITÓRIAS", SOBE],
    [`${d}`, "DERROTAS", CAI],
    [`${taxaVitoria(v, d)}%`, "TAXA DE VITÓRIA", "#fff"],
    [`${v + d}`, "PARTIDAS", "#fff"],
  ];
  const gap = 14 * s;
  const lado = (largura - gap * (colunas - 1)) / colunas;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width: largura, gap }}>
      {itens.map(([valor, rotulo, corValor]) => (
        <div
          key={rotulo}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: lado,
            padding: `${14 * s}px 0 ${12 * s}px`,
            borderRadius: 16 * s,
            background: `linear-gradient(180deg, ${rgba("#ffffff", 0.1)} 0%, ${rgba("#ffffff", 0.03)} 100%)`,
            border: `2px solid ${rgba(cor, 0.55)}`,
          }}
        >
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 54 * s, lineHeight: 1, color: corValor }}>{valor}</div>
          <div style={{ display: "flex", marginTop: 6 * s, fontSize: Math.min(17 * s, 19), letterSpacing: 1.2, color: CLARO }}>{rotulo}</div>
        </div>
      ))}
    </div>
  );
}

/** Fundo metálico da moldura: faixas claras e escuras alternadas, como o brilho de uma carta colecionável. */
export function metalico(t: TierCarta) {
  return `linear-gradient(135deg, ${t.claro} 0%, ${t.cor} 18%, ${t.escuro} 36%, ${t.claro} 50%, ${t.cor} 64%, ${t.escuro} 82%, ${t.claro} 100%)`;
}

/** Ornamento de canto da moldura: losango metálico com uma pedra no centro. */
function OrnamentoCanto({ t, tamanho, estilo }: { t: TierCarta; tamanho: number; estilo: Record<string, number | string> }) {
  return (
    <div
      style={{
        display: "flex",
        position: "absolute",
        width: tamanho,
        height: tamanho,
        alignItems: "center",
        justifyContent: "center",
        transform: "rotate(45deg)",
        background: `linear-gradient(135deg, ${t.claro} 0%, ${t.cor} 50%, ${t.escuro} 100%)`,
        border: `3px solid ${t.escuro}`,
        borderRadius: tamanho * 0.14,
        boxShadow: `0 0 ${tamanho * 0.6}px ${rgba(t.claro, 0.55)}`,
        ...estilo,
      }}
    >
      <div style={{ display: "flex", width: tamanho * 0.36, height: tamanho * 0.36, borderRadius: tamanho * 0.08, background: t.claro, border: `2px solid ${t.escuro}` }} />
    </div>
  );
}

/** Os quatro ornamentos, centrados nos cantos de uma caixa `largura`×`altura` posicionada em (x, y). */
export function OrnamentosCantos({ t, tamanho, x, y, largura, altura }: { t: TierCarta; tamanho: number; x: number; y: number; largura: number; altura: number }) {
  const m = tamanho / 2;
  const cantos: [number, number][] = [
    [x - m, y - m],
    [x + largura - m, y - m],
    [x - m, y + altura - m],
    [x + largura - m, y + altura - m],
  ];
  // Camada própria por cima de tudo, para os losangos ficarem presos aos cantos da moldura.
  return (
    <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: x * 2 + largura, height: y * 2 + altura }}>
      {cantos.map(([left, top]) => (
        <OrnamentoCanto key={`${left}-${top}`} t={t} tamanho={tamanho} estilo={{ left, top }} />
      ))}
    </div>
  );
}

/** Medidas da moldura colecionável num cartão de `largura`×`altura` na escala `s`. */
function geometriaColecionavel(largura: number, altura: number, s: number) {
  const fora = 22 * s;
  const borda = 12 * s;
  const raio = 46 * s;
  const w = largura - 2 * fora;
  const h = altura - 2 * fora;
  return { fora, borda, raio, w, h, interna: { largura: w - 2 * borda - 4, altura: h - 2 * borda - 4 } };
}

const chaveTier = (t: TierCarta) => `${t.cor}${t.claro}${t.escuro}`;
const chaveMoldura = (lado: "base" | "topo", t: TierCarta, largura: number, altura: number, s: number) =>
  `moldura-${lado}|${chaveTier(t)}|${largura}|${altura}|${s}`;

/** Atrás do conteúdo: fundo escuro e borda metálica com brilho. */
function montarMolduraBase(t: TierCarta, largura: number, altura: number, s: number) {
  const { fora, raio, w, h } = geometriaColecionavel(largura, altura, s);
  return (
    <div style={{ display: "flex", width: largura, height: altura, padding: fora, background: "#030805" }}>
      <div style={{ display: "flex", width: w, height: h, borderRadius: raio, background: metalico(t), boxShadow: `0 0 ${40 * s}px ${rgba(t.cor, 0.45)}` }} />
    </div>
  );
}

/** Por cima do conteúdo: brilho interno e ornamentos dos cantos (transparente no meio). */
function montarMolduraTopo(t: TierCarta, largura: number, altura: number, s: number) {
  const { fora, borda, raio, w, h, interna } = geometriaColecionavel(largura, altura, s);
  return (
    <div style={{ display: "flex", width: largura, height: altura, position: "relative" }}>
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: fora + borda + 2,
          top: fora + borda + 2,
          width: interna.largura,
          height: interna.altura,
          borderRadius: raio - borda,
          boxShadow: `inset 0 0 ${50 * s}px ${rgba(t.claro, 0.35)}`,
        }}
      />
      <OrnamentosCantos t={t} tamanho={44 * s} x={fora + borda / 2 + raio * 0.3} y={fora + borda / 2 + raio * 0.3} largura={w - borda - raio * 0.6} altura={h - borda - raio * 0.6} />
    </div>
  );
}

/** Tamanhos e escalas em que a moldura colecionável é usada (destaque do jogador no feed e no stories). */
const USOS_COLECIONAVEL: [number, number, number][] = [
  [1080, 1080, 1],
  [1080, 1920, 1.25],
];

/**
 * Desenha uma vez, para o jogo, as camadas fixas dos cartões (fundo em todos os tamanhos e a moldura
 * colecionável em cada nível), para os PNGs reaproveitarem as imagens prontas. Chamar antes de montar.
 */
export async function prepararCamadasCom(jogoId: JogoId, renderizar: Renderizador) {
  const jogo = buscarJogo(jogoId);
  if (!jogo) return;
  const tarefas: Promise<void>[] = [];
  const fundo = (l: number, a: number) => tarefas.push(prepararCamadaCom(renderizar, chaveFundo(jogo, l, a), l, a, () => svgFundoJogo(jogo, l, a)));
  for (const f of FORMATOS) fundo(f.largura, f.altura);
  for (const [l, a, s] of USOS_COLECIONAVEL) {
    const g = geometriaColecionavel(l, a, s);
    fundo(g.interna.largura, g.interna.altura);
    // Os níveis da moldura: ouro, prata e bronze no pódio e a cor do jogo do 4º em diante.
    for (const pos of [1, 2, 3, 4]) {
      const t = tierDaCarta(pos, jogo.cor, jogo.corTexto);
      tarefas.push(prepararCamadaCom(renderizar, chaveMoldura("base", t, l, a, s), l, a, () => montarMolduraBase(t, l, a, s)));
      tarefas.push(prepararCamadaCom(renderizar, chaveMoldura("topo", t, l, a, s), l, a, () => montarMolduraTopo(t, l, a, s)));
    }
  }
  await Promise.all(tarefas);
}

/**
 * Só as camadas fixas de um destaque do jogador (fundo interno e moldura do nível da posição), para o
 * gerador do navegador não desenhar as dos outros formatos e níveis. O resultado é o mesmo do build.
 */
export async function prepararCamadasDoJogador(jogoId: JogoId, posicao: number, formato: "feed" | "stories", renderizar: Renderizador) {
  const jogo = buscarJogo(jogoId);
  if (!jogo) return;
  const [l, a, s] = USOS_COLECIONAVEL[formato === "stories" ? 1 : 0];
  const g = geometriaColecionavel(l, a, s);
  const t = tierDaCarta(posicao, jogo.cor, jogo.corTexto);
  await Promise.all([
    prepararCamadaCom(renderizar, chaveFundo(jogo, g.interna.largura, g.interna.altura), g.interna.largura, g.interna.altura, () =>
      svgFundoJogo(jogo, g.interna.largura, g.interna.altura),
    ),
    prepararCamadaCom(renderizar, chaveMoldura("base", t, l, a, s), l, a, () => montarMolduraBase(t, l, a, s)),
    prepararCamadaCom(renderizar, chaveMoldura("topo", t, l, a, s), l, a, () => montarMolduraTopo(t, l, a, s)),
  ]);
}

/**
 * (Ideia 8) Moldura de carta colecionável em volta do destaque do jogador: borda metálica (ouro, prata e
 * bronze no pódio, a cor do jogo para os demais, as mesmas da carta), cantos bem arredondados,
 * ornamentos nos cantos e brilho interno. O conteúdo é desenhado pela Moldura de sempre, só que menor.
 * O fundo/borda e o brilho/ornamentos são camadas fixas (veja prepararCamadasCom).
 */
function MolduraColecionavel({
  jogo,
  posicao,
  largura,
  altura,
  padding,
  s,
  children,
}: {
  jogo: Jogo;
  posicao: number;
  largura: number;
  altura: number;
  padding: string;
  s: number;
  children: ReactNode;
}) {
  const t = tierDaCarta(posicao, jogo.cor, jogo.corTexto);
  const { fora, borda, raio, w, h, interna } = geometriaColecionavel(largura, altura, s);
  const camada = { largura, altura, estilo: { position: "absolute", left: 0, top: 0 } };
  return (
    <div style={{ display: "flex", width: largura, height: altura, position: "relative" }}>
      <CamadaFixa chave={chaveMoldura("base", t, largura, altura, s)} montar={() => montarMolduraBase(t, largura, altura, s)} {...camada} />
      <div
        style={{
          display: "flex",
          position: "absolute",
          left: fora + borda,
          top: fora + borda,
          width: w - 2 * borda,
          height: h - 2 * borda,
          borderRadius: raio - borda,
          overflow: "hidden",
          border: `2px solid ${rgba(t.escuro, 0.9)}`,
        }}
      >
        <Moldura jogo={jogo} largura={interna.largura} altura={interna.altura} padding={padding} s={s} rodapeDireita={rodapeTexto(jogo)}>
          {children}
        </Moldura>
      </div>
      <CamadaFixa chave={chaveMoldura("topo", t, largura, altura, s)} montar={() => montarMolduraTopo(t, largura, altura, s)} {...camada} />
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
  const serie = recursos().serie(l.conta.id, jogoId, periodo, 40);
  const v = l.variacaoElo;
  if (formato === "stories") return storiesDoJogador(jogo, l, info, serie);
  const s = 1;
  const grade = temPartidas(l);
  // Largura útil dentro da moldura colecionável: 1080 − 2×(22 + 12 + 2) − 2×60 de padding.
  const util = 1080 - 2 * 36 - 2 * 60;
  const tamNick = caber(l.conta.nickNoJogo, larguraNick(jogoId, racaAoLadoDoNick(l), 640, 96), 96);
  return (
    <MolduraColecionavel jogo={jogo} posicao={l.atual.posicaoBR} largura={1080} altura={1080} padding="50px 60px 34px" s={s}>
      <MarcaDaguaFaccao jogoId={jogoId} faccao={l.conta.faccaoPrincipal} tamanho={560} estilo={{ right: -90, top: 170 }} />
      <Cabeca jogo={jogo} s={s} direita="DESTAQUE" />
      <div style={{ display: "flex", alignItems: "center", gap: 30, marginTop: 34 }}>
        <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} uf={l.jogador.uf} tamanho={150} />
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <NickComRaca jogoId={jogoId} faccao={racaAoLadoDoNick(l)} tamanho={tamNick}>
            <NickComSombra nick={l.conta.nickNoJogo} tamanho={tamNick} cor={jogo.cor} />
          </NickComRaca>
          <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: CLARO }}>
            <div style={{ display: "flex" }}>{`#${l.atual.posicaoBR} do Brasil${noMundo(l)}`}</div>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 40, marginTop: 26 }}>
        <div style={{ display: "flex", flexDirection: "column", flexShrink: 0 }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 36, color: AMARELO, letterSpacing: 2 }}>{jogo.rating}</div>
          <RatingBrilhante valor={l.atual.elo} tamanho={grade ? 220 : 250} cor={jogo.cor} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, paddingBottom: 10 }}>
          <VariacaoDestaque l={l} info={info} rating={jogo.rating} s={0.92} />
        </div>
      </div>
      {grade ? (
        <div style={{ display: "flex", marginTop: 26 }}>
          <GradeEstatisticas l={l} s={0.9} cor={jogo.cor} largura={util} />
        </div>
      ) : null}
      <div style={{ display: "flex", flex: 1, alignItems: "flex-end" }}>
        <MiniGrafico pontos={serie} largura={util} altura={grade ? 110 : 170} cor={v >= 0 ? SOBE : CAI} area />
      </div>
    </MolduraColecionavel>
  );
}

/** Bandeira do Brasil desenhada em SVG: sai igual no build e no gerador do navegador, sem buscar nada. */
export function BandeiraBR({ largura, raio = 0 }: { largura: number; raio?: number }) {
  const altura = Math.round(largura * 0.7);
  return (
    <svg width={largura} height={altura} viewBox="0 0 100 70" style={{ borderRadius: raio, flexShrink: 0 }}>
      <rect width="100" height="70" rx={(raio * 100) / largura} fill="#009c3b" />
      <path d="M50 7 L93 35 L50 63 L7 35 Z" fill="#ffdf00" />
      <circle cx="50" cy="35" r="16" fill="#002776" />
      <path d="M34.6 31.5 Q50 27 65.6 37.5 L65 40 Q50 30 34.2 34.2 Z" fill="#ffffff" />
    </svg>
  );
}

/** Destaque do jogador no stories (1080×1920): foto grande, espaço para o @ e rating no centro. */
function storiesDoJogador(jogo: Jogo, l: LinhaRanking, info: ReturnType<typeof infoPeriodo>, serie: number[]) {
  const s = 1.25;
  // Largura útil dentro da moldura colecionável: 1080 − 2×(22 + 12 + 2)×1,25 − 2×64 de padding.
  const util = 1080 - 2 * 45 - 2 * 64;
  const v = l.variacaoElo;
  const a = l.atual;
  const grade = temPartidas(l);
  const foto = grade ? 220 : 300;
  const posicoes: [string, string][] = [[`#${a.posicaoBR}`, "NO BRASIL"]];
  if (a.posicaoMundial) posicoes.push([`#${a.posicaoMundial}`, "NO MUNDO"]);
  const tamNick = caber(l.conta.nickNoJogo, larguraNick(jogo.id, racaAoLadoDoNick(l), util - 20, grade ? 120 : 136), grade ? 120 : 136);
  return (
    <MolduraColecionavel jogo={jogo} posicao={a.posicaoBR} largura={1080} altura={1920} padding="96px 64px 80px" s={s}>
      <MarcaDaguaFaccao jogoId={jogo.id} faccao={l.conta.faccaoPrincipal} tamanho={760} estilo={{ left: 115, top: 1080 }} />
      <Cabeca jogo={jogo} s={s} direita="DESTAQUE" />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, alignItems: "center", justifyContent: "space-between", padding: "44px 0 8px" }}>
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
            <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} uf={l.jogador.uf} tamanho={foto} />
          </div>
          <NickComRaca jogoId={jogo.id} faccao={racaAoLadoDoNick(l)} tamanho={tamNick} estilo={{ marginTop: 24 }}>
            <NickComSombra nick={l.conta.nickNoJogo} tamanho={tamNick} cor={jogo.cor} />
          </NickComRaca>
          {/* Espaço para o Max colar o @ do jogador no stories. */}
          <EspacoMarcar altura={72} traco={4} largura={460} estilo={{ marginTop: 18 }} />
          <div style={{ display: "flex", alignItems: "center", gap: 36, marginTop: 26 }}>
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
                <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 60, color: i ? "#fff" : AMARELO, lineHeight: 1 }}>{n}</div>
                <div style={{ display: "flex", fontSize: 24, color: CLARO, letterSpacing: 2 }}>{r}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 50, color: AMARELO, letterSpacing: 4 }}>{jogo.rating}</div>
          <RatingBrilhante valor={a.elo} tamanho={grade ? 250 : 300} cor={jogo.cor} alinhar="center" />
          <div style={{ display: "flex", marginTop: 30 }}>
            <VariacaoDestaque l={l} info={info} rating={jogo.rating} s={1.05} centro />
          </div>
        </div>
        <GradeEstatisticas l={l} s={1.2} cor={jogo.cor} largura={util} />
        <MiniGrafico pontos={serie} largura={util} altura={grade ? 150 : 220} cor={v >= 0 ? SOBE : CAI} area />
      </div>
    </MolduraColecionavel>
  );
}

/** Legenda sugerida para acompanhar o cartão. */
export function legendaCartao(jogoId: JogoId, periodo: Periodo, modelo: ModeloRanking): string {
  const jogo = buscarJogo(jogoId)!;
  const linhas = recursos().ranking(jogoId, periodo);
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
  // Moldura, foto e rótulos na cor do jogo, como as cartas do post de abertura; o selo segue ouro/prata/bronze.
  const tJogo = tierDaCarta(4, jogo.cor, jogo.corTexto);
  const icone = recursos().iconeJogo(jogoId);
  const a = l.atual;
  const fotoUrl = recursos().foto(l.jogador.fotoUrl);
  const retrato = 480;
  const marcaFaccao = faccaoVisivel(jogoId, l.conta.faccaoPrincipal);
  // Moldura limpa, como as cartas do post de abertura: sem borda metálica, só sombra e brilho na cor do jogo.
  const fora = 18;
  const raio = 60;
  // Nick sozinho e maior, sem a linha "Brasil · #N no mundo".
  const tamNick = caber(l.conta.nickNoJogo, larguraNick(jogoId, racaAoLadoDoNick(l), 860, 140), 140);
  return (
    <div
      style={{
        width: largura,
        height: altura,
        display: "flex",
        padding: fora,
        background: "#030805",
        fontFamily: "Inter",
        color: "#fff",
        position: "relative",
      }}
    >
      <div
        style={{
          display: "flex",
          flex: 1,
          borderRadius: raio,
          boxShadow: `0 0 60px ${rgba(jogo.cor, 0.6)}`,
        }}
      >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          borderRadius: raio,
          boxShadow: `inset 0 0 60px ${rgba(tJogo.claro, 0.32)}`,
          background: `linear-gradient(180deg, ${misturar(jogo.cor, ESCURO, 0.45)} 0%, ${ESCURO} 46%, #040a07 100%)`,
          padding: "40px 52px 36px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Marca d'água: a raça no WC3 (ideia 10); nos outros jogos, o ícone do jogo, como antes. */}
        {marcaFaccao ? (
          <MarcaDaguaFaccao jogoId={jogoId} faccao={marcaFaccao} tamanho={620} estilo={{ right: -170, top: 300 }} />
        ) : icone ? (
          // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
          <img src={icone} width={560} height={560} alt="" style={{ position: "absolute", right: -150, top: 330, opacity: 0.08 }} />
        ) : null}
        {/* Faixa do Brasil no topo: bandeira e "#N DO BRASIL" sobre um verde que some na cor do jogo. */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            margin: "-40px -52px 0",
            padding: "22px 52px 22px 40px",
            background: "linear-gradient(90deg, #0a6b31 0%, rgba(10,107,49,.55) 45%, rgba(10,107,49,0) 100%)",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              position: "absolute",
              left: 0,
              bottom: 0,
              width: "100%",
              height: 5,
              backgroundImage: "linear-gradient(90deg, #ffdf00 0%, rgba(255,223,0,.6) 50%, rgba(255,223,0,0) 100%)",
            }}
          />
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <BandeiraBR largura={104} raio={10} />
            <div style={{ display: "flex", alignItems: "baseline", gap: 14, fontFamily: "Barlow", color: "#ffdf00" }}>
              <div style={{ display: "flex", fontSize: 84, lineHeight: 1 }}>{`#${a.posicaoBR}`}</div>
              <div style={{ display: "flex", fontSize: 50, color: "#fff", letterSpacing: 2 }}>DO BRASIL</div>
            </div>
          </div>
          {icone ? (
            // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
            <img src={icone} width={112} height={112} alt="" />
          ) : null}
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 30 }}>
          <div
            style={{
              display: "flex",
              width: retrato + 24,
              height: retrato + 24,
              borderRadius: 48,
              padding: 12,
              background: `linear-gradient(160deg, ${tJogo.claro}, ${tJogo.escuro})`,
              boxShadow: `0 0 40px ${rgba(jogo.cor, 0.45)}`,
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
                <SemFoto jogoId={jogoId} raca={racaNoAvatar(l)} tamanho={retrato} />
              </div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 26 }}>
          <NickComRaca jogoId={jogoId} faccao={racaAoLadoDoNick(l)} tamanho={tamNick}>
            <NickComSombra nick={l.conta.nickNoJogo} tamanho={tamNick} cor={jogo.cor} />
          </NickComRaca>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: "auto" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 36, color: tJogo.claro, letterSpacing: 3 }}>{jogo.rating}</div>
            <RatingBrilhante valor={a.elo} tamanho={180} cor={jogo.cor} />
          </div>
          <GradeEstatisticas l={l} s={0.82} cor={tJogo.claro} colunas={2} largura={440} />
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
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <LogoMarca tamanho={36} />
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 32, color: "#fff" }}>
              {MARCA_CARTAO}
            </div>
          </div>
          <div style={{ display: "flex" }}>{rodapeTexto(jogo)}</div>
        </div>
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

/**
 * Com os cartões de jogador desligados (lista vazia), o export estático exige ao menos uma rota em cada
 * pasta de cartão de jogador: sai só este PNG pequeno avisando que estão desligados.
 */
export const ARQUIVO_DESLIGADO = "cartoes-desligados.png";

export function ouDesligado<T>(lista: T[], desligado: T): T[] {
  return lista.length ? lista : [desligado];
}

// ---------------------------------------------------------------------------------------------
// Capa semanal (sugestão 4 das capas): três cartas colecionáveis lado a lado com o top 3 do jogo.
// O líder fica no centro, maior e por cima; o 2º à esquerda e o 3º à direita, levemente inclinados.
// Usa o ranking de 7 dias e não depende da lista de cartões de jogador.

/** Formatos da capa: retrato 4:5 do feed e 9:16 do stories. */
export type FormatoCapa = "feed" | "stories";

/** "22/11 a 29/11": a semana que termina na última coleta do jogo. */
function semanaDaCapa(jogoId: JogoId) {
  const fim = recursos().dataColeta(jogoId);
  if (!fim) return "";
  const inicio = new Date(fim.getTime() - 7 * 24 * 3600 * 1000);
  return `${diaMes(inicio)} a ${diaMes(fim)}`;
}

/** Carta colecionável pequena, de `w`×`h`, no mesmo estilo da carta do jogador (ouro, prata ou bronze). */
function MiniCarta({ jogo, l, w, h }: { jogo: Jogo; l: LinhaRanking; w: number; h: number }) {
  const pos = l.atual.posicaoBR;
  const t = tierDaCarta(pos, jogo.cor, jogo.corTexto);
  const k = w / 300;
  const borda = Math.round(12 * k);
  const raio = Math.round(30 * k);
  const pad = Math.round(16 * k);
  const fotoUrl = recursos().foto(l.jogador.fotoUrl);
  const retrato = Math.round(w * 0.52);
  const faccao = faccaoVisivel(jogo.id, l.conta.faccaoPrincipal);
  const icone = recursos().iconeJogo(jogo.id);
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
          boxShadow: `0 ${Math.round(18 * k)}px ${Math.round(40 * k)}px rgba(0,0,0,.55), 0 0 ${Math.round(34 * k)}px ${rgba(t.cor, 0.55)}`,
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
            background: `linear-gradient(180deg, ${misturar(jogo.cor, ESCURO, 0.45)} 0%, ${ESCURO} 50%, #040a07 100%)`,
            padding: `${pad}px ${pad}px ${Math.round(pad * 1.1)}px`,
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Marca d'água: a raça no WC3 e no SC2; nos outros jogos, o ícone do jogo. */}
          {faccao ? (
            <MarcaDaguaFaccao jogoId={jogo.id} faccao={faccao} tamanho={w * 0.95} estilo={{ right: -w * 0.32, top: h * 0.3 }} />
          ) : icone ? (
            // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
            <img src={icone} width={w * 0.85} height={w * 0.85} alt="" style={{ position: "absolute", right: -w * 0.28, top: h * 0.34, opacity: 0.08 }} />
          ) : null}
          <div style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                height: 46 * k,
                padding: `0 ${13 * k}px`,
                borderRadius: 12 * k,
                background: `linear-gradient(160deg, ${t.claro}, ${t.cor})`,
                color: t.texto,
                fontFamily: "Barlow",
                fontSize: 36 * k,
                lineHeight: 1,
              }}
            >
              {`#${pos}`}
            </div>
            {/* Com a raça no retrato (SC2 sem foto), o canto mostra o ícone do jogo para não repetir. */}
            {faccao && !racaNoAvatar(l) ? (
              <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={46 * k} />
            ) : icone ? (
              // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
              <img src={icone} width={46 * k} height={46 * k} alt="" />
            ) : null}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 10 * k,
              padding: Math.round(6 * k),
              borderRadius: 24 * k,
              background: `linear-gradient(160deg, ${t.claro}, ${t.escuro})`,
            }}
          >
            {fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo ImageResponse
              <img src={fotoUrl} width={retrato} height={retrato} alt="" style={{ borderRadius: 19 * k, objectFit: "cover" }} />
            ) : (
              <div
                style={{
                  display: "flex",
                  width: retrato,
                  height: retrato,
                  borderRadius: 19 * k,
                  background: "linear-gradient(180deg, #1b2b22, #0b1510)",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#6f8579",
                  fontFamily: "Barlow",
                  fontSize: retrato * 0.62,
                }}
              >
                <SemFoto jogoId={jogo.id} raca={racaNoAvatar(l)} tamanho={retrato} />
              </div>
            )}
          </div>
          <NickComSombra nick={nick} tamanho={caber(nick, w * 0.8, 46 * k)} cor={jogo.cor} estilo={{ marginTop: 12 * k }} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "auto", paddingTop: 8 * k }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 22 * k, color: t.claro, letterSpacing: 3 * k, marginBottom: 4 * k }}>
              {jogo.rating}
            </div>
            <RatingBrilhante valor={l.atual.elo} tamanho={78 * k} cor={jogo.cor} alinhar="center" />
          </div>
        </div>
      </div>
      <OrnamentosCantos
        t={t}
        tamanho={24 * k}
        x={borda / 2 + raio * 0.3}
        y={borda / 2 + raio * 0.3}
        largura={w - borda - raio * 0.6}
        altura={h - borda - raio * 0.6}
      />
    </div>
  );
}

interface DisposicaoCapa {
  largura: number;
  altura: number;
  s: number;
  padding: string;
  px: number;
  titulo: number;
  /** Largura da carta do líder e das laterais (a altura é 1,52 × a largura). */
  centro: number;
  lado: number;
  /** Quanto as cartas laterais descem em relação à do centro. */
  desce: number;
  /** Quanto as cartas laterais avançam sobre a margem, para tamparem menos as do centro. */
  sangra: number;
  marcar: boolean;
}

const DISPOSICAO_CAPA: Record<FormatoCapa, DisposicaoCapa> = {
  feed: { largura: CARTA.largura, altura: CARTA.altura, s: 1, padding: "56px 60px 44px", px: 60, titulo: 112, centro: 430, lado: 315, desce: 80, sangra: 26, marcar: false },
  stories: { largura: 1080, altura: 1920, s: 1.25, padding: "130px 70px 110px", px: 70, titulo: 128, centro: 450, lado: 335, desce: 100, sangra: 40, marcar: true },
};

/** Capa do ranking da semana: título, semana e as três cartas do pódio. */
export function elementoCapa({ jogoId, formato }: { jogoId: JogoId; formato: FormatoCapa }) {
  const jogo = buscarJogo(jogoId)!;
  const D = DISPOSICAO_CAPA[formato];
  const linhas = recursos().ranking(jogoId, "7d").map(paraCartao).slice(0, 3);
  if (linhas.length === 0) return cartaoSemDados(jogo, D.largura, D.altura);
  const { s } = D;
  const util = D.largura - 2 * D.px;
  const hc = Math.round(D.centro * 1.52);
  const hl = Math.round(D.lado * 1.52);
  const pilula = D.marcar ? { altura: 58, traco: 4, margem: 50, largura: 240 } : null;
  // Folga de 20 px em cima e embaixo para o brilho e a inclinação das laterais.
  const alturaCartas = Math.max(hc, D.desce + hl) + 40;
  const alturaGrupo = alturaCartas + (pilula ? pilula.altura + pilula.margem : 0);
  // Halo do líder, contido na área das cartas para não deixar borda reta.
  const halo = haloRadial(misturar(jogo.cor, "#ffd60a", 0.35), util * 0.5, alturaCartas * 0.5, alturaCartas * 0.5, 0.6);
  const semana = semanaDaCapa(jogoId);
  // Ordem de desenho: laterais primeiro, para o líder ficar por cima delas.
  const cartas = [
    { l: linhas[1], w: D.lado, h: hl, left: -D.sangra, top: D.desce, giro: -7 },
    { l: linhas[2], w: D.lado, h: hl, left: util - D.lado + D.sangra, top: D.desce, giro: 7 },
    { l: linhas[0], w: D.centro, h: hc, left: (util - D.centro) / 2, top: 0, giro: 0 },
  ].filter((c) => c.l);
    return (
    <Moldura jogo={jogo} largura={D.largura} altura={D.altura} padding={D.padding} s={s} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita="TOP 3 BR" />
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        {tituloCartao("Ranking da semana", D.titulo, jogo, `${26 * s}px 0 ${10 * s}px`)}
        <div style={{ display: "flex", alignItems: "center", gap: 14 * s, fontFamily: "Barlow", fontSize: 40 * s, color: CLARO, letterSpacing: 1 }}>
          <div style={{ display: "flex", color: AMARELO }}>{jogo.nome.toUpperCase()}</div>
          {semana ? <div style={{ display: "flex" }}>{`· ${semana}`}</div> : null}
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", position: "relative", width: util, height: alturaGrupo, backgroundImage: halo }}>
            {cartas.map((c) => (
              <div
                key={c.l.conta.id}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "absolute", left: c.left, top: c.top + 20, width: c.w }}
              >
                <div style={{ display: "flex", transform: `rotate(${c.giro}deg)` }}>
                  <MiniCarta jogo={jogo} l={c.l} w={c.w} h={c.h} />
                </div>
              </div>
            ))}
            {/* Stories: uma pílula para marcar (@) cada jogador, numa linha abaixo das três cartas. */}
            {pilula
              ? cartas.map((c) => (
                  <EspacoMarcar
                    key={`marcar-${c.l.conta.id}`}
                    altura={pilula.altura}
                    traco={pilula.traco}
                    largura={pilula.largura}
                    estilo={{ position: "absolute", left: c.left + c.w / 2 - pilula.largura / 2, top: alturaCartas + pilula.margem }}
                  />
                ))
              : null}
          </div>
        </div>
      </div>
    </Moldura>
  );
}

export function legendaCapa(jogoId: JogoId): string {
  const jogo = buscarJogo(jogoId)!;
  const linhas = recursos().ranking(jogoId, "7d").slice(0, 3);
  if (!linhas.length) return "";
  const semana = semanaDaCapa(jogoId);
  const podio = linhas.map((l) => `${l.atual.posicaoBR}º ${l.conta.nickNoJogo} (${l.atual.elo})`).join(", ");
  return `Ranking da semana de ${jogo.nome}${semana ? ` (${semana})` : ""}: ${podio}. Top 3 do Brasil em ${jogo.rating}. ${rodapeTexto(jogo)}.`;
}
