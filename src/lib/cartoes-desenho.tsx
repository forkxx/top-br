// Cartões para redes sociais: stories 9:16, feed 1:1 e horizontal 16:9 (1920×1080),
// mais a carta do jogador e as capas.
// O JSX daqui é desenhado pelo Satori (ImageResponse no build e o gerador do navegador nos
// cartões de jogador), que só entende flexbox e estilos inline, por isso não usa as classes do site.
// Este módulo não lê arquivos nem o módulo de dados: tudo vem de recursos() (recursos-cartao.ts).

import type { ReactElement, ReactNode } from "react";
import { destaquesDoRanking } from "./destaques";
import { corDaFaccao, faccaoVisivel } from "./faccoes";
import { diaMes, diaMesHora, taxaVitoria } from "./formato";
import { buscarJogo, infoPeriodo } from "./jogos";
import { COR_CAI, COR_SOBE, LOGO_CHEVRONS, LOGO_SOMBRA, MARCA_CARTAO } from "./marca";
import { ICONES_FACCAO, arquivoFaccao } from "./icones-faccao";
import { recursos } from "./recursos-cartao";
import { rotuloJanela, textoJanela } from "./janela";
import { uriHexagonos } from "./fundo-hex";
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

/** Letras a mais que o ambiente consegue desenhar (no build, a fonte de reserva CJK); no navegador não há. */
let coberturaExtra: ((c: string) => boolean) | null = null;
export function usarCoberturaExtra(f: (c: string) => boolean) {
  coberturaExtra = f;
}

function letraNaFonte(c: string) {
  if (!FORA_DA_FONTE.test(c)) return c;
  if (coberturaExtra?.(c)) return c;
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
export const SOBE = COR_SOBE;
export const CAI = COR_CAI;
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
            fontFamily: "Inter, CJK",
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
            fontFamily: "Barlow, CJK",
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
            fontFamily: "Inter, CJK",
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
          fontFamily: "Inter, CJK",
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
  nickPx,
  pilulaPx = PILULA_LISTA.largura,
  podio = false,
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
  /** Tamanho fixo do nick, em px (no stories, 36 px no mínimo); sem isso, 32 × s. */
  nickPx?: number;
  /** Largura da pílula de marcar (@), em px antes da escala. */
  pilulaPx?: number;
  /** 1º, 2º e 3º com borda em ouro, prata e bronze, na mesma largura e fonte das outras linhas (stories). */
  podio?: boolean;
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
            nickPx={nickPx}
            pilulaPx={pilulaPx}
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
        const tier = podio && l.atual.posicaoBR <= 3 ? tierDaCarta(l.atual.posicaoBR, "#ffffff", "#000000") : null;
        const brilho = tier
          ? {
              ...estiloVidro(s, largura),
              // A borda mais grossa come do padding, para o conteúdo ficar alinhado com as outras linhas.
              padding: `${4 * s - (Math.max(2, 3 * s) - Math.max(1, 1.5 * s))}px ${VIDRO_PX * s - (Math.max(2, 3 * s) - Math.max(1, 1.5 * s))}px`,
              border: `${Math.max(2, 3 * s)}px solid ${tier.cor}`,
              backgroundImage: `linear-gradient(90deg, ${rgba(tier.cor, 0.3)} 0%, ${rgba(tier.cor, 0.1)} 50%, ${rgba(tier.cor, 0.04)} 100%)`,
              boxShadow: `0 0 ${14 * s}px ${rgba(tier.cor, 0.45)}`,
            }
          : lider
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
        // Modo compacto: colunas mais estreitas.
        const c = compacto
          ? { gap: 10, pos: 44, elo: 84, seta: 66 }
          : { gap: 16, pos: 52, elo: 96, seta: 78 };
        // Nick sempre no mesmo tamanho (o dos vizinhos); o que não couber termina em "…".
        const fonteNick = nickPx ?? 32 * s;
        return (
          <div key={l.conta.id} style={{ display: "flex", alignItems: "center", gap: c.gap * s, fontSize: 32 * s, ...(vidro ? { lineHeight: 1 } : {}), ...brilho }}>
            <div style={{ display: "flex", width: c.pos * s, fontFamily: "Barlow, CJK", fontSize: 46 * s, color: AMARELO }}>
              {l.atual.posicaoBR}
            </div>
            <AvatarCartao linha={l} nome={l.conta.nickNoJogo} fotoUrl={l.jogador.fotoUrl} tamanho={48 * s} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10 * s,
                // O nick ocupa o que sobra entre o avatar e os números; a pílula de marcar tem largura fixa.
                flexGrow: 1,
                flexShrink: 1,
                flexBasis: 0,
                minWidth: 0,
                overflow: "hidden",
              }}
            >
              {faccao ? <IconeFaccaoCartao jogoId={l.conta.jogoId} faccao={faccao} tamanho={40 * s} /> : null}
              <div style={{ display: "block", fontWeight: 500, fontSize: fonteNick, minWidth: 0, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{l.conta.nickNoJogo}</div>
            </div>
            {marcar ? (
              <EspacoMarcar
                altura={PILULA_LISTA.altura * s}
                traco={Math.max(2, 3 * s)}
                largura={pilulaPx * s}
                estilo={{ flexShrink: 0, marginLeft: "auto" }}
              />
            ) : null}
            {grafico ? <MiniGrafico pontos={serie} largura={96 * s} altura={34 * s} cor={subiu ? SOBE : CAI} /> : null}
            <div style={{ display: "flex", width: c.elo * s, justifyContent: "flex-end", fontFamily: "Barlow, CJK", fontSize: 42 * s }}>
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
                  fontFamily: "Barlow, CJK",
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
              <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: (primeiro ? 44 : 38) * s, lineHeight: 1 }}>{l.atual.elo}</div>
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
                fontFamily: "Barlow, CJK",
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

/**
 * Fundo padrão dos cartões: malha de hexágonos na cor do jogo (verde da marca nos cartões gerais).
 * Ver fundo-hex.ts.
 */
export function svgFundoJogo(jogo: Jogo, largura: number, altura: number) {
  // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
  return <img src={uriHexagonos(jogo.cor, largura, altura)} width={largura} height={altura} alt="" />;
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
  return (
    <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: largura, height: altura }}>
      <CamadaFixa chave={chaveFundo(jogo, largura, altura)} largura={largura} altura={altura} montar={() => svgFundoJogo(jogo, largura, altura)} />
    </div>
  );
}

/** Halo suave em gradiente radial: elipse de raios (rx, ry) centrada na horizontal, a `y` px do topo. */
function haloRadial(cor: string, rx: number, ry: number, y: number, forca: number) {
  return `radial-gradient(ellipse ${Math.round(rx)}px ${Math.round(ry)}px at 50% ${Math.round(y)}px, ${rgba(cor, forca)} 0%, ${rgba(cor, forca * 0.4)} 45%, ${rgba(cor, 0)} 100%)`;
}

/**
 * Rodapé único de todos os cartões: logo e TOP BR BY FORKXX à esquerda, fonte e dia/hora da coleta à
 * direita, na mesma linha em todos os formatos (no stories a letra da direita não cresce com a escala,
 * para a linha caber nos 1080 px).
 */
export function RodapeCartao({ s, direita }: { s: number; direita: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 20 * s,
        color: CLARO,
        borderTop: "2px solid rgba(255,255,255,.22)",
        paddingTop: 16 * s,
        marginTop: 20 * s,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 * s, flexShrink: 0 }}>
        <LogoMarca tamanho={36 * s} />
        <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 32 * s, color: "#fff" }}>{MARCA_CARTAO}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", textAlign: "right", fontSize: 22 * Math.min(s, 1.1), flexShrink: 1 }}>{direita}</div>
    </div>
  );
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
        fontFamily: "Inter, CJK",
        position: "relative",
      }}
    >
      <FundoJogo jogo={jogo} largura={largura} altura={altura} />
      <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: largura, height: 14 * s, background: jogo.cor }} />
      {children}
      <RodapeCartao s={s} direita={rodapeDireita} />
    </div>
  );
}

/**
 * Ícone do jogo dentro de um selo quadrado na cor do jogo: o mesmo peso visual para os cinco jogos
 * (o "IV" do AoE4 e o "W" do WC3 não somem no fundo) em todos os cartões.
 */
export function SeloIcone({ jogo, icone, tamanho, estilo = {} }: { jogo: Jogo; icone: string | null; tamanho: number; estilo?: Record<string, number | string> }) {
  const miolo = Math.round(tamanho * 0.78);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: tamanho,
        height: tamanho,
        flexShrink: 0,
        borderRadius: tamanho * 0.22,
        background: `linear-gradient(160deg, ${misturar(jogo.cor, "#ffffff", 0.18)}, ${jogo.cor})`,
        border: `${Math.max(1.5, tamanho * 0.03)}px solid rgba(255,255,255,0.4)`,
        ...estilo,
      }}
    >
      {icone ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
        <img src={icone} width={miolo} height={miolo} alt="" style={{ width: miolo, height: miolo }} />
      ) : (
        <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho * 0.34, color: jogo.corTexto }}>{jogo.sigla}</div>
      )}
    </div>
  );
}

/**
 * Cabeçalho padrão dos cartões: ícone, linha amarela "JOGO · TIPO" e o período à direita (o título
 * grande vem logo abaixo, quando o cartão tem um). `icone` troca o selo do jogo por outro ícone
 * (a marca, a bandeira) nos cartões gerais.
 */
export function Cabeca({ jogo, s, direita, rotulo = "RANKING BR", icone, soRotulo = false }: { jogo: Jogo; s: number; direita?: string; rotulo?: string; icone?: ReactNode; soRotulo?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 * s }}>
      {icone ?? <SeloIcone jogo={jogo} icone={recursos().iconeJogo(jogo.id)} tamanho={66 * s} estilo={{ margin: `${-10 * s}px 0` }} />}
      <div style={{ display: "flex", flex: 1, fontFamily: "Barlow, CJK", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 }}>
        {soRotulo ? rotulo : `${jogo.nome.toUpperCase()} · ${rotulo}`}
      </div>
      {direita ? <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 30 * s, color: CLARO }}>{direita}</div> : null}
    </div>
  );
}

/** Texto do período à direita do cabeçalho: "7 DIAS" ou, com a janela parcial, "DESDE 28/11 · 4 DIAS". */
export function rotuloPeriodoCartao(jogoId: JogoId, periodo: Periodo) {
  return (rotuloJanela(recursos().janela(jogoId, periodo)) ?? infoPeriodo(periodo).rotulo).toUpperCase();
}

export function rodapeTexto(jogo: Jogo) {
  const data = recursos().dataColeta(jogo.id);
  return `Dados: ${recursos().fonte(jogo.id) ?? jogo.fonte}${data ? ` · ${diaMesHora(data)}` : ""}`;
}

/** Cartão para um jogo que ainda não tem coleta. */
export function cartaoSemDados(jogo: Jogo, largura: number, altura: number, opcoes: { rotuloCabeca?: string; rodape?: string; texto?: string } = {}) {
  return (
    <Moldura jogo={jogo} largura={largura} altura={altura} padding="72px" s={1} rodapeDireita={opcoes.rodape ?? rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={1} rotulo={opcoes.rotuloCabeca} />
      <div style={{ display: "flex", flex: 1, alignItems: "center", fontFamily: "Barlow, CJK", fontSize: 96, lineHeight: 1 }}>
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

/** Zona segura do stories (px): o Instagram cobre o topo com a barra do perfil e a base com o campo de resposta. */
export const STORIES_TOPO = 250;
export const STORIES_BASE = 340;

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  feed: {
    paisagem: false, s: 1, sl: 0.9, padding: "56px 72px 44px", px: 72, tamanhoTitulo: 84, nOutros: 2, fracaoLista: 1, grafico: true,
    marcar: false,
  },
  stories: {
    paisagem: false, s: 1.25, sl: 1.3, padding: `${STORIES_TOPO}px 80px ${STORIES_BASE}px`, px: 80, tamanhoTitulo: 124, nOutros: 4, fracaoLista: 1, grafico: true,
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
  stories: { titulo: 92, podio: { s: 1.12, degrau: 168 }, lista: { sl: 1.0, colunas: 1, espaco: 0.72, grafico: false }, lado: false, fracaoPodio: 1 },
  horizontal: { titulo: 100, podio: { s: 1.3, degrau: 250 }, lista: { sl: 0.94, colunas: 1, espaco: 0.95, grafico: false }, lado: true, fracaoPodio: 0.46 },
};

export function tituloCartao(texto: string, tamanho: number, jogo: Jogo, margem: string) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Barlow, CJK",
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

/**
 * Título em dois níveis, igual nos três formatos: o nome do cartão em branco e, logo abaixo, o período
 * em amarelo ("da semana", "do dia", "do mês"). Sem `resto`, vira o título de uma linha de sempre.
 */
export function TituloDuplo({ texto, resto, tamanho, jogo, margem }: { texto: string; resto?: string; tamanho: number; jogo: Jogo; margem: string }) {
  if (!resto) return tituloCartao(texto, tamanho, jogo, margem);
  return (
    <div style={{ display: "flex", flexDirection: "column", margin: margem }}>
      {tituloCartao(texto, tamanho, jogo, "0")}
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho * 0.62, lineHeight: 1, color: AMARELO, marginTop: tamanho * 0.08 }}>{resto}</div>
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
  const titulo = opcoes.titulo ? (
    tituloCartao(opcoes.titulo, T.titulo, jogo, `${16 * s}px 0 ${T.lado ? 34 : 22}px`)
  ) : (
    <TituloDuplo texto="Top 15" resto={info.curto} tamanho={T.titulo} jogo={jogo} margem={`${16 * s}px 0 ${T.lado ? 34 : 22}px`} />
  );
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
  // Stories: a lista inteira em linhas largas, todas com a mesma fonte (nick de 36 px); o top 3 se destaca pela borda
  // em ouro, prata e bronze, no lugar do pódio,
  // tudo dentro da zona segura.
  const listaStories =
    formato === "stories" ? (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 14 * s, paddingTop: 16 * s }}>
        <ListaCurta linhas={linhas.slice(0, 3)} s={1} periodo={periodo} largura={util} grafico={false} espaco={0.6} marcar vidro compacto podio lado={opcoes.lado} nickPx={36} pilulaPx={150} />
        {resto.length ? <ListaCurta linhas={resto} s={1} periodo={periodo} largura={util} grafico={false} espaco={0.6} marcar vidro compacto lado={opcoes.lado} nickPx={36} pilulaPx={150} /> : null}
      </div>
    ) : null;
  return (
    <Moldura jogo={jogo} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={opcoes.rodape ?? rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita={opcoes.direita ?? rotuloPeriodoCartao(jogo.id, periodo)} rotulo={opcoes.rotuloCabeca} />
      {listaStories ? (
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {titulo}
          {listaStories}
        </div>
      ) : T.lado ? (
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

/** Elemento do cartão de ranking (top 15) para o ImageResponse. Quem subiu e quem caiu ficam em cartoes-variacao.tsx. */
export function elementoCartao({ jogoId, periodo, formato }: { jogoId: JogoId; periodo: Periodo; formato: FormatoCartao }) {
  const jogo = buscarJogo(jogoId)!;
  const linhas = recursos().ranking(jogoId, periodo).map(paraCartao);
  const dim = FORMATOS.find((f) => f.id === formato)!;
  if (linhas.length === 0) return cartaoSemDados(jogo, dim.largura, dim.altura);
  return cartaoTop(jogo, linhas, periodo, formato);
}

function linhaDoJogador(jogoId: JogoId, periodo: Periodo, slug: string) {
  return recursos().ranking(jogoId, periodo).find((l) => l.jogador.slug === slug) ?? null;
}

/** (Ideia 3) Brilho na cor do jogo atrás do rating grande: um halo radial e um leve brilho no próprio número (suavizados em 30/11/2026: nas cores claras, como o dourado do AoM, ficava forte demais). */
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
          background: `radial-gradient(ellipse at center, ${rgba(cor, 0.5)} 0%, ${rgba(cor, 0.2)} 35%, ${rgba(cor, 0)} 68%)`,
        }}
      />
      <div
        style={{
          display: "flex",
          fontFamily: "Barlow, CJK",
          fontSize: tamanho,
          lineHeight: 0.86,
          color: "#fff",
          textShadow: `0 0 ${tamanho * 0.1}px ${rgba(cor, 0.65)}, 0 0 ${tamanho * 0.26}px ${rgba(cor, 0.35)}`,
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
  const base = { display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho, lineHeight: 1, whiteSpace: "nowrap" as const };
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
          <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 54 * s, lineHeight: 1, color: corValor }}>{valor}</div>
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

/**
 * Desenha uma vez, para o jogo, as camadas fixas dos cartões (o fundo em todos os tamanhos), para os
 * PNGs reaproveitarem as imagens prontas. Chamar antes de montar.
 */
export async function prepararCamadasCom(jogoId: JogoId, renderizar: Renderizador) {
  const jogo = buscarJogo(jogoId);
  if (!jogo) return;
  await Promise.all(FORMATOS.map((f) => prepararCamadaCom(renderizar, chaveFundo(jogo, f.largura, f.altura), f.largura, f.altura, () => svgFundoJogo(jogo, f.largura, f.altura))));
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

/** Legenda sugerida para acompanhar o cartão. */
export function legendaCartao(jogoId: JogoId, periodo: Periodo, modelo: ModeloRanking): string {
  const jogo = buscarJogo(jogoId)!;
  const linhas = recursos().ranking(jogoId, periodo);
  const destaques = destaquesDoRanking(linhas);
  const janela = recursos().janela(jogoId, periodo);
  const info = { ...infoPeriodo(periodo), texto: textoJanela(periodo, janela, infoPeriodo(periodo).texto) };
  // Top 15: o título diz "da semana", então a janela parcial vai entre parênteses; nos outros, no lugar de "nos últimos 7 dias".
  const avisoTop = janela?.parcial ? ` (${textoJanela(periodo, janela, "").trim()})` : "";
  const aviso = "";
  if (linhas.length === 0) return `Ainda não há dados de ${jogo.nome}.`;
  if (modelo === "top10") {
    const top = linhas.slice(0, 15);
    const lista = top.map((l) => `${l.atual.posicaoBR}. ${l.conta.nickNoJogo} (${l.atual.elo})`).join("\n");
    return `Top ${top.length} brasileiro de ${jogo.nome} ${info.curto}${avisoTop}:\n${lista}`;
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
  const d = destaques.maiorQueda;
  return d
    ? `${d.conta.nickNoJogo} foi quem mais caiu no ranking BR de ${jogo.nome} ${info.texto}: ${-d.variacaoPosicao} posições, agora em #${d.atual.posicaoBR}${aviso}.`
    : `Ninguém caiu no ranking BR de ${jogo.nome} ${info.texto}${aviso}.`;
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
  // Sem foto: o retrato mostra o ícone da raça (WC3 e SC2) ou o nome da civilização/deus (AoE e AoM)
  // sobre a cor da facção; o "?" fica só para quem não tem nenhuma das duas informações.
  const faccaoRetrato = fotoUrl ? "" : l.conta.faccaoPrincipal || "";
  const iconeRetrato = !!faccaoRetrato && !!arquivoFaccao(jogoId, faccaoRetrato);
  const faccaoNick = iconeRetrato ? "" : racaAoLadoDoNick(l);
  const tamNick = caber(l.conta.nickNoJogo, larguraNick(jogoId, faccaoNick, 860, 140), 140);
  return (
    <div
      style={{
        width: largura,
        height: altura,
        display: "flex",
        padding: fora,
        background: "#030805",
        fontFamily: "Inter, CJK",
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
            <div style={{ display: "flex", alignItems: "baseline", gap: 14, fontFamily: "Barlow, CJK", color: "#ffdf00" }}>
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
                  background: faccaoRetrato
                    ? `radial-gradient(circle at 50% 40%, ${rgba(corDaFaccao(jogoId, faccaoRetrato), 0.55)}, #0b1510 78%)`
                    : `linear-gradient(180deg, #1b2b22, #0b1510)`,
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#6f8579",
                  fontFamily: "Barlow, CJK",
                  fontSize: 300,
                }}
              >
                {iconeRetrato ? (
                  <IconeFaccaoCartao jogoId={jogoId} faccao={faccaoRetrato} tamanho={Math.round(retrato * 0.62)} />
                ) : faccaoRetrato ? (
                  <div style={{ display: "flex", padding: "0 30px", textAlign: "center", color: "#ffffff", fontSize: caber(faccaoRetrato, 420, 110), lineHeight: 1, textShadow: "0 6px 18px rgba(0,0,0,0.5)" }}>
                    {nickDoCartao(faccaoRetrato).toUpperCase()}
                  </div>
                ) : (
                  <SemFoto jogoId={jogoId} raca={racaNoAvatar(l)} tamanho={retrato} />
                )}
              </div>
            )}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 26 }}>
          <NickComRaca jogoId={jogoId} faccao={faccaoNick} tamanho={tamNick}>
            <NickComSombra nick={l.conta.nickNoJogo} tamanho={tamNick} cor={jogo.cor} />
          </NickComRaca>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginTop: "auto" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 36, color: tJogo.claro, letterSpacing: 3 }}>{jogo.rating}</div>
            <RatingBrilhante valor={a.elo} tamanho={180} cor={jogo.cor} />
          </div>
          <GradeEstatisticas l={l} s={0.82} cor={tJogo.claro} colunas={2} largura={440} />
        </div>
        <RodapeCartao s={1} direita={rodapeTexto(jogo)} />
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

/**
 * Carta das capas (capa de abertura e capa do jogo): moldura limpa, sem borda metálica, só sombra e
 * brilho na cor do jogo, retrato com aro na cor do jogo, tarja com o nome do jogo na base e o selo da
 * posição (ouro, prata ou bronze). `lado` (-1, 0, 1) diz para que lado a tarja alinha o nome.
 */
export function CartaVitrine({
  jogo,
  l,
  w,
  h,
  lado = 0,
  posicao = 1,
  sombraDaPosicao = false,
}: {
  jogo: Jogo;
  l: LinhaRanking;
  w: number;
  h: number;
  lado?: number;
  posicao?: number;
  /** Na Capa do jogo: o brilho em volta da carta sai em ouro, prata ou bronze, conforme a posição. */
  sombraDaPosicao?: boolean;
}) {
  const t = tierDaCarta(4, jogo.cor, jogo.corTexto);
  const ouro = tierDaCarta(posicao, jogo.cor, jogo.corTexto);
  const k = w / 300;
  const raio = Math.round(30 * k);
  const pad = Math.round(15 * k);
  const fotoUrl = recursos().foto(l.jogador.fotoUrl);
  const retrato = Math.round(w * 0.5);
  // No SC2 sem foto, a raça já está no retrato e sai do lado do nick.
  const faccao = faccaoVisivel(jogo.id, racaAoLadoDoNick(l));
  const icone = recursos().iconeJogo(jogo.id);
  const nick = l.conta.nickNoJogo;
  return (
    <div style={{ display: "flex", position: "relative", width: w, height: h }}>
      <div
        style={{
          display: "flex",
          width: w,
          height: h,
          // Moldura minimalista: sem borda metálica, só a sombra e um brilho na cor do jogo.
          borderRadius: raio,
          boxShadow: sombraDaPosicao
            ? `0 ${Math.round(18 * k)}px ${Math.round(40 * k)}px rgba(0,0,0,.6), 0 0 ${Math.round(26 * k)}px ${rgba(ouro.claro, 0.95)}, 0 0 ${Math.round(70 * k)}px ${rgba(ouro.cor, 0.7)}`
            : `0 ${Math.round(18 * k)}px ${Math.round(40 * k)}px rgba(0,0,0,.6), 0 0 ${Math.round(40 * k)}px ${rgba(jogo.cor, 0.45)}`,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            flex: 1,
            borderRadius: raio,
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
                fontFamily: "Barlow, CJK",
                fontSize: 34 * k,
                lineHeight: 1,
              }}
            >
              {`#${posicao}`}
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
                  fontFamily: "Barlow, CJK",
                  fontSize: retrato * 0.62,
                }}
              >
                <SemFoto jogoId={jogo.id} raca={racaNoAvatar(l)} tamanho={retrato} />
              </div>
            )}
          </div>
          {/* Raça ao lado do nick, só no WC3 e no SC2 (faccaoVisivel). */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 * k, marginTop: 11 * k, maxWidth: w * 0.86 }}>
            {faccao ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={34 * k} /> : null}
            <NickComSombra nick={nick} tamanho={caber(nick, w * (faccao ? 0.66 : 0.8), 44 * k)} cor={jogo.cor} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: "auto", paddingTop: 6 * k }}>
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 19 * k, color: t.claro, letterSpacing: 3 * k, marginBottom: 3 * k }}>{jogo.rating}</div>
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
              fontFamily: "Barlow, CJK",
              // Encolhe o nome para caber inteiro nas cartas menores das pontas.
              fontSize: Math.min(22 * k, (w * 0.7) / (jogo.nome.length * 0.6)),
              letterSpacing: 2 * k,
            }}
          >
            {jogo.nome.toUpperCase()}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Formatos da capa: retrato 4:5 do feed, 9:16 do stories e horizontal 16:9. */
export type FormatoCapa = "feed" | "stories" | "horizontal";

/** "22/11 a 29/11": a semana que termina na última coleta do jogo. */
function semanaDaCapa(jogoId: JogoId) {
  const fim = recursos().dataColeta(jogoId);
  if (!fim) return "";
  const inicio = new Date(fim.getTime() - 7 * 24 * 3600 * 1000);
  return `${diaMes(inicio)} a ${diaMes(fim)}`;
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
  /** Horizontal: largura da coluna de texto à esquerda (título, semana e o pódio em linhas); as cartas ficam à direita. */
  coluna?: number;
}

const DISPOSICAO_CAPA: Record<FormatoCapa, DisposicaoCapa> = {
  feed: { largura: CARTA.largura, altura: CARTA.altura, s: 1, padding: "56px 60px 44px", px: 60, titulo: 112, centro: 430, lado: 315, desce: 80, sangra: 26, marcar: false },
  stories: { largura: 1080, altura: 1920, s: 1.25, padding: `${STORIES_TOPO}px 70px ${STORIES_BASE}px`, px: 70, titulo: 112, centro: 450, lado: 335, desce: 100, sangra: 40, marcar: true },
  horizontal: { largura: 1920, altura: 1080, s: 1.1, padding: "52px 88px 40px", px: 88, titulo: 120, centro: 430, lado: 320, desce: 80, sangra: 0, marcar: false, coluna: 700 },
};

/** Capa do ranking da semana: título, semana e as três cartas do pódio. */
export function elementoCapa({ jogoId, formato }: { jogoId: JogoId; formato: FormatoCapa }) {
  const jogo = buscarJogo(jogoId)!;
  const D = DISPOSICAO_CAPA[formato];
  const linhas = recursos().ranking(jogoId, "7d").map(paraCartao).slice(0, 3);
  if (linhas.length === 0) return cartaoSemDados(jogo, D.largura, D.altura);
  const { s } = D;
  // No 16:9 as cartas ocupam só a área à direita da coluna de texto.
  const util = D.largura - 2 * D.px - (D.coluna ?? 0);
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
  const grupoCartas = (
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", position: "relative", width: util, height: alturaGrupo, backgroundImage: halo }}>
            {cartas.map((c) => (
              <div
                key={c.l.conta.id}
                style={{ display: "flex", flexDirection: "column", alignItems: "center", position: "absolute", left: c.left, top: c.top + 20, width: c.w }}
              >
                <div style={{ display: "flex", transform: `rotate(${c.giro}deg)` }}>
                  <CartaVitrine jogo={jogo} l={c.l} w={c.w} h={c.h} lado={Math.sign(c.giro)} posicao={c.l.atual.posicaoBR} sombraDaPosicao />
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
  );
  const subtitulo = (
    <div style={{ display: "flex", alignItems: "center", gap: 14 * s, fontFamily: "Barlow, CJK", fontSize: 40 * s, color: CLARO, letterSpacing: 1 }}>
      <div style={{ display: "flex", color: AMARELO }}>{jogo.nome.toUpperCase()}</div>
      {semana ? <div style={{ display: "flex" }}>{`· ${semana}`}</div> : null}
    </div>
  );
  if (D.coluna) {
    // 16:9: título, semana e o pódio em linhas na coluna da esquerda; as três cartas à direita.
    const medalha = [null, "#ffd60a", "#cfd8dc", "#d08a4a"];
    return (
      <Moldura jogo={jogo} largura={D.largura} altura={D.altura} padding={D.padding} s={s} rodapeDireita={rodapeTexto(jogo)}>
        <Cabeca jogo={jogo} s={s} direita="TOP 3 BR" />
        <div style={{ display: "flex", flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: D.coluna, paddingRight: 90 }}>
            {tituloCartao("Top 3 da semana", D.titulo, jogo, `0 0 ${14 * s}px`)}
            {subtitulo}
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 44 }}>
              {linhas.map((l) => {
                const p = l.atual.posicaoBR;
                return (
                  <div key={l.conta.id} style={{ display: "flex", alignItems: "center", gap: 20, fontFamily: "Barlow, CJK", fontSize: 44, color: CLARO }}>
                    <div style={{ display: "flex", width: 74, color: medalha[p] ?? CLARO }}>{`${p}º`}</div>
                    <div style={{ display: "flex", flex: 1, color: "#fff", overflow: "hidden", whiteSpace: "nowrap" }}>{l.conta.nickNoJogo}</div>
                    <div style={{ display: "flex", color: AMARELO }}>{`${l.atual.elo}`}</div>
                  </div>
                );
              })}
            </div>
          </div>
          {grupoCartas}
        </div>
      </Moldura>
    );
  }
  return (
    <Moldura jogo={jogo} largura={D.largura} altura={D.altura} padding={D.padding} s={s} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita="TOP 3 BR" />
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        {tituloCartao("Top 3 da semana", D.titulo, jogo, `${26 * s}px 0 ${10 * s}px`)}
        {subtitulo}
        {grupoCartas}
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
