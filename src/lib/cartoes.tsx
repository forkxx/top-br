// Cartões para redes sociais (feed 1080×1080 e stories 1080×1920).
// O JSX daqui é desenhado pelo ImageResponse (Satori), que só entende flexbox
// e estilos inline, por isso não usa as classes do site.

import type { ReactNode } from "react";
import { comSinal, diaMes } from "./formato";
import { buscarJogo, infoPeriodo } from "./jogos";
import { dataDaColeta, destaquesDoRanking, rankingDoJogo } from "./ranking";
import type { JogoId, LinhaRanking, Periodo } from "./tipos";

export type ModeloCartao = "top10" | "subiu" | "caiu" | "lider";
export type FormatoCartao = "feed" | "stories";

export const MODELOS: { id: ModeloCartao; rotulo: string }[] = [
  { id: "top10", rotulo: "Top 10" },
  { id: "subiu", rotulo: "Quem subiu" },
  { id: "caiu", rotulo: "Quem caiu" },
  { id: "lider", rotulo: "Líder do Brasil" },
];

export const FORMATOS: { id: FormatoCartao; rotulo: string; largura: number; altura: number }[] = [
  { id: "feed", rotulo: "Feed 1080×1080", largura: 1080, altura: 1080 },
  { id: "stories", rotulo: "Stories 1080×1920", largura: 1080, altura: 1920 },
];

export function ehModelo(m: string): m is ModeloCartao {
  return MODELOS.some((x) => x.id === m);
}

export function ehFormato(f: string): f is FormatoCartao {
  return FORMATOS.some((x) => x.id === f);
}

export function urlCartao(jogo: JogoId, periodo: Periodo, modelo: ModeloCartao, formato: FormatoCartao) {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/cartoes/imagem/${jogo}/${periodo}/${modelo}/${formato}.png`;
}

const VERDE = "#0a5a32";
const AMARELO = "#ffd60a";
const AZUL = "#123f9c";
const SOBE = "#7dffad";
const CAI = "#ff9aa5";
const CLARO = "#cfe8d9";

function Triangulo({ tamanho, cor, paraBaixo }: { tamanho: number; cor: string; paraBaixo?: boolean }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 10 10">
      <path d={paraBaixo ? "M0.5 1 L9.5 1 L5 9 Z" : "M5 1 L9.5 9 L0.5 9 Z"} fill={cor} />
    </svg>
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

interface Contexto {
  jogoId: JogoId;
  periodo: Periodo;
  formato: FormatoCartao;
}

function dadosDoCartao(jogoId: JogoId, periodo: Periodo) {
  const jogo = buscarJogo(jogoId)!;
  const linhas = rankingDoJogo(jogoId, periodo);
  return { jogo, linhas, destaques: destaquesDoRanking(linhas), info: infoPeriodo(periodo) };
}

function ListaCurta({ linhas, s, mostrarElo = true }: { linhas: LinhaRanking[]; s: number; mostrarElo?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 * s }}>
      {linhas.map((l) => (
        <div key={l.conta.id} style={{ display: "flex", alignItems: "center", gap: 18 * s, fontSize: 34 * s }}>
          <div style={{ display: "flex", width: 56 * s, fontFamily: "Barlow", fontSize: 44 * s, color: AMARELO }}>
            {l.atual.posicaoBR}
          </div>
          <div style={{ display: "flex", flex: 1, fontWeight: 500 }}>{l.conta.nickNoJogo}</div>
          {mostrarElo ? (
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 40 * s }}>{l.atual.elo}</div>
          ) : null}
          <div style={{ display: "flex", width: 110 * s, justifyContent: "flex-end" }}>
            <Seta linha={l} tamanho={30 * s} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Destaque({
  rotulo,
  linha,
  valor,
  sobe,
  texto,
  periodo,
  s,
}: {
  rotulo: string;
  linha: LinhaRanking | null;
  valor: number;
  sobe: boolean;
  texto: string;
  periodo: string;
  s: number;
}) {
  if (!linha) {
    return <div style={{ display: "flex", fontSize: 44 * s, color: CLARO }}>{rotulo}</div>;
  }
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 104 * s, lineHeight: 1 }}>{linha.conta.nickNoJogo}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 20 * s, marginTop: 18 * s, color: AMARELO }}>
        <Triangulo tamanho={110 * s} cor={AMARELO} paraBaixo={!sobe} />
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 190 * s, lineHeight: 1 }}>{Math.abs(valor)}</div>
        <div style={{ display: "flex", fontSize: 38 * s, color: "#fff", maxWidth: 360 * s }}>{`posições ${periodo}`}</div>
      </div>
      <div style={{ display: "flex", fontSize: 36 * s, marginTop: 18 * s, color: CLARO }}>{texto}</div>
    </div>
  );
}

/** Elemento do cartão para o ImageResponse. */
export function elementoCartao({ jogoId, periodo, formato, modelo }: Contexto & { modelo: ModeloCartao }) {
  const { jogo, linhas, destaques, info } = dadosDoCartao(jogoId, periodo);
  const stories = formato === "stories";
  const s = stories ? 1.25 : 1;

  let titulo = "";
  let corpo: ReactNode = null;

  if (modelo === "top10") {
    titulo = `Top 10 BR ${info.curto}`;
    corpo = <ListaCurta linhas={linhas.slice(0, 10)} s={stories ? 1.35 : 0.92} />;
  } else if (modelo === "subiu") {
    const d = destaques.maiorAlta;
    titulo = "Quem mais subiu";
    const outros = linhas
      .filter((l) => !l.novo && l.variacaoPosicao > 0 && l !== d)
      .sort((a, b) => b.variacaoPosicao - a.variacaoPosicao)
      .slice(0, stories ? 4 : 2);
    corpo = (
      <div style={{ display: "flex", flexDirection: "column", gap: 40 * s }}>
        <Destaque
          rotulo="Ninguém subiu no período"
          linha={d}
          valor={d?.variacaoPosicao ?? 0}
          sobe
          texto={d ? `Agora #${d.atual.posicaoBR} do Brasil com ${d.atual.elo} de ELO (${comSinal(d.variacaoElo)})` : ""}
          periodo={info.naJanela}
          s={s}
        />
        {outros.length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 * s }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO }}>TAMBÉM SUBIRAM</div>
            <ListaCurta linhas={outros} s={s * 0.9} />
          </div>
        ) : null}
      </div>
    );
  } else if (modelo === "caiu") {
    const d = destaques.maiorQueda;
    titulo = "Quem mais caiu";
    const outros = linhas
      .filter((l) => !l.novo && l.variacaoPosicao < 0 && l !== d)
      .sort((a, b) => a.variacaoPosicao - b.variacaoPosicao)
      .slice(0, stories ? 4 : 2);
    corpo = (
      <div style={{ display: "flex", flexDirection: "column", gap: 40 * s }}>
        <Destaque
          rotulo="Ninguém caiu no período"
          linha={d}
          valor={d?.variacaoPosicao ?? 0}
          sobe={false}
          texto={d ? `Agora #${d.atual.posicaoBR} do Brasil com ${d.atual.elo} de ELO (${comSinal(d.variacaoElo)})` : ""}
          periodo={info.naJanela}
          s={s}
        />
        {outros.length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 * s }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO }}>TAMBÉM CAÍRAM</div>
            <ListaCurta linhas={outros} s={s * 0.9} />
          </div>
        ) : null}
      </div>
    );
  } else {
    const l = destaques.lider;
    titulo = "Líder do Brasil";
    corpo = (
      <div style={{ display: "flex", flexDirection: "column", gap: 36 * s }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 140 * s, lineHeight: 1, color: AMARELO }}>
            {l.conta.nickNoJogo}
          </div>
          <div style={{ display: "flex", fontSize: 40 * s, marginTop: 16 * s }}>
            {`${l.atual.elo} de ELO · ${l.conta.faccaoPrincipal}`}
          </div>
          <div style={{ display: "flex", fontSize: 34 * s, marginTop: 8 * s, color: CLARO }}>
            {l.novo ? `Chegou ao topo ${info.texto}` : `${comSinal(l.variacaoElo)} de ELO ${info.texto} · #${l.atual.posicaoMundial} no mundo`}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 * s }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO }}>NA COLA</div>
          <ListaCurta linhas={linhas.slice(1, stories ? 6 : 4)} s={s * 0.9} />
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: stories ? "120px 80px 100px" : "64px 72px 52px",
        background: stories ? `linear-gradient(170deg, ${VERDE} 62%, ${AZUL})` : VERDE,
        color: "#fff",
        fontFamily: "Inter",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 * s }}>
        <div
          style={{
            display: "flex",
            width: 44 * s,
            height: 44 * s,
            borderRadius: 10,
            background: AMARELO,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Triangulo tamanho={26 * s} cor={VERDE} />
        </div>
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 36 * s, color: AMARELO, letterSpacing: 1 }}>
          {`${jogo.nome.toUpperCase()} · RANKING BR`}
        </div>
      </div>
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: stories ? 120 : 84, lineHeight: 1, margin: `${20 * s}px 0 ${36 * s}px` }}>
        {titulo}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: stories ? "center" : "flex-start" }}>
        {corpo}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 24 * s,
          color: CLARO,
          borderTop: "2px solid rgba(255,255,255,.25)",
          paddingTop: 18 * s,
        }}
      >
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 32 * s, color: "#fff" }}>TOP BR</div>
        <div style={{ display: "flex" }}>{`${jogo.modo} · ${diaMes(dataDaColeta(jogoId))} · dados fictícios`}</div>
      </div>
    </div>
  );
}

/** Legenda sugerida para acompanhar o cartão. */
export function legendaCartao(jogoId: JogoId, periodo: Periodo, modelo: ModeloCartao): string {
  const { jogo, linhas, destaques, info } = dadosDoCartao(jogoId, periodo);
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
