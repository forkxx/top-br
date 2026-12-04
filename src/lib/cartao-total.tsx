// Cartão "Brasileiros nas rankeds": quantas contas brasileiras estão no ranking 1v1 de cada jogo e a
// soma dos cinco, com os mesmos números do site (o contador de cada página de ranking, lib/ranking.ts
// totalRastreado). Onde a coleta não lê o ranking inteiro, o cartão diz até onde ela vai e o número
// leva "+" (é um piso, não o total):
//   - WC3: a coleta lê todas as ligas 1v1 da temporada (Europa e América) e filtra os brasileiros: total.
//   - AoE2: o ranking inteiro uma vez por dia; nas outras coletas, o top 5.000 mais os brasileiros que a
//     leitura completa achou abaixo dele (scripts/fontes/aoe2.ts): total.
//   - AoM: a coleta lê a Supremacia 1v1 inteira (scripts/fontes/aom.ts): total.
//   - AoE4: a coleta lê as 1.000 primeiras contas BR; quando a API informa o total do filtro por país
//     (dados/estado.json, totalBr), vale esse total.
//   - SC2: quem se inscreveu na ladder da CBSC2 (com quantos jogaram nesta temporada).
// A soma conta contas por jogo: quem joga mais de um jogo entra em cada um.
// Desenhado pelo ImageResponse (Satori): só flexbox e estilos inline. Sai em stories 9:16, feed 1:1 e horizontal 16:9.

import type { ReactElement } from "react";
import { AMARELO, BandeiraBR, CLARO, Cabeca, Moldura, STORIES_BASE, STORIES_TOPO, SeloIcone, rgba } from "./cartoes";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { GERAL } from "./cartoes-variacao";
import { misturar } from "./carta";
import { ESTADO, contasDeTemporadaAnterior, fonteDoJogo, infoDoSnapshot } from "./dados";
import { diaMes, diaMesHora } from "./formato";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { JOGOS } from "./jogos";
import { snapshotAtual, totalRastreado } from "./ranking";
import type { Jogo } from "./tipos";

export { prepararCamadasMundial as prepararCamadasTotal } from "./cartao-mundial";

/** Até onde vai a leitura do ranking mundial nos jogos da World's Edge (o `topo` de scripts/fontes). */
const TOPO_LIDO: Partial<Record<string, number>> = {};
/** Contas BR que a coleta do AoE4 lê por vez (scripts/fontes/aoe4.ts, PAGINAS × 50). */
const LIMITE_AOE4 = 1000;

const numero = new Intl.NumberFormat("pt-BR");
const fmt = (n: number) => numero.format(n);

interface TotalJogo {
  jogo: Jogo;
  total: number;
  /** O número é um piso: a coleta não lê o ranking inteiro. */
  parcial: boolean;
  /** "Ladder 1v1 · temporada 25", "1v1 Random Map · top 5.000 mundial". */
  alcance: string;
  /** Texto do alcance na legenda. */
  alcanceLegenda: string;
  coletadoEm: string;
}

function totalDoJogo(jogo: Jogo): TotalJogo | null {
  const snap = snapshotAtual(jogo.id);
  if (!snap) return null;
  const rastreado = totalRastreado(jogo.id);
  const temporada = infoDoSnapshot(snap.id)?.temporada ?? null;
  const base = { jogo, coletadoEm: snap.coletadoEm };
  const daTemporada = temporada ? ` · temporada ${temporada}` : "";
  switch (jogo.id) {
    case "wc3":
      return { ...base, total: rastreado, parcial: false, alcance: `Ladder 1v1${daTemporada}`, alcanceLegenda: `ladder 1v1 da W3Champions${temporada ? `, temporada ${temporada}` : ""}` };
    case "aoe4": {
      const daFonte = ESTADO.aoe4?.totalBr;
      if (typeof daFonte === "number" && daFonte >= rastreado)
        return { ...base, total: daFonte, parcial: false, alcance: `Ranked 1v1${daTemporada}`, alcanceLegenda: `ranked 1v1 do aoe4world${temporada ? `, temporada ${temporada}` : ""}` };
      // A coleta parou no limite (contadas as contas da lista de exclusão, que saem do ranking do site).
      const noLimite = Math.max(rastreado, ESTADO.aoe4?.entradas ?? 0) >= LIMITE_AOE4;
      return {
        ...base,
        total: rastreado,
        parcial: noLimite,
        alcance: noLimite ? `Ranked 1v1 · a coleta lê até ${fmt(LIMITE_AOE4)} contas BR` : `Ranked 1v1${daTemporada}`,
        alcanceLegenda: noLimite ? `ranked 1v1; a coleta lê até ${LIMITE_AOE4} contas BR` : "ranked 1v1 do aoe4world",
      };
    }
    case "sc2": {
      const atuais = rastreado - contasDeTemporadaAnterior("sc2");
      return {
        ...base,
        total: rastreado,
        // A CBSC2 é uma comunidade inscrita, não o ladder inteiro: o alcance diz isso, sem o "+".
        parcial: false,
        alcance: `Inscritos na ladder da CBSC2 · ${fmt(atuais)} nesta temporada`,
        alcanceLegenda: `inscritos na ladder da CBSC2, ${atuais} com partidas nesta temporada`,
      };
    }
    default: {
      const topo = TOPO_LIDO[jogo.id];
      const modo = jogo.id === "aom" ? "Supremacia 1v1" : jogo.id === "aoe2" ? "1v1 Random Map" : "Ranking 1v1";
      return {
        ...base,
        total: rastreado,
        parcial: !!topo,
        alcance: topo ? `${modo} · top ${fmt(topo)} mundial` : modo,
        alcanceLegenda: topo ? `${modo}, só no top ${fmt(topo)} mundial` : modo,
      };
    }
  }
}

function dadosTotal() {
  const jogos = JOGOS.map(totalDoJogo)
    .filter((t): t is TotalJogo => !!t && t.total > 0)
    .sort((a, b) => b.total - a.total);
  const soma = jogos.reduce((s, t) => s + t.total, 0);
  const parcial = jogos.some((t) => t.parcial);
  const datas = jogos.map((t) => new Date(t.coletadoEm).getTime());
  const data = datas.length ? new Date(Math.max(...datas)) : null;
  const fontes = [...new Set(jogos.map((t) => fonteDoJogo(t.jogo.id) ?? t.jogo.fonte))];
  return { jogos, soma, parcial, data, fontes };
}

function rodape(fontes: string[], data: Date | null, curto = false) {
  const quem = curto && fontes.length > 2 ? `${fontes.length} fontes` : fontes.join(", ");
  return fontes.length ? `Dados: ${quem}${data ? ` · ${diaMesHora(data)}` : ""}` : "";
}

/** Número grande com brilho e, quando é um piso, o "+" amarelo. */
function NumeroGrande({ valor, mais, tamanho, cor }: { valor: number; mais: boolean; tamanho: number; cor: string }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start" }}>
      <div
        style={{
          display: "flex",
          fontFamily: "Barlow, CJK",
          fontSize: tamanho,
          lineHeight: 0.9,
          color: "#ffffff",
          letterSpacing: -tamanho * 0.01,
          textShadow: `0 0 ${Math.round(tamanho * 0.3)}px ${rgba(misturar(cor, "#ffffff", 0.25), 0.8)}`,
        }}
      >
        {fmt(valor)}
      </div>
      {mais ? <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho * 0.5, lineHeight: 0.9, color: AMARELO, marginLeft: tamanho * 0.03 }}>+</div> : null}
    </div>
  );
}

/** Barra empilhada: a fatia de cada jogo na soma, na cor dele. */
function BarraFatias({ jogos, soma, altura }: { jogos: TotalJogo[]; soma: number; altura: number }) {
  return (
    <div style={{ display: "flex", width: "100%", height: altura, borderRadius: altura / 2, overflow: "hidden", background: "rgba(255,255,255,0.08)", border: "1.5px solid rgba(255,255,255,0.22)" }}>
      {jogos.map((t, i) => (
        <div
          key={t.jogo.id}
          style={{
            display: "flex",
            width: `${(t.total / soma) * 100}%`,
            height: "100%",
            background: `linear-gradient(180deg, ${misturar(t.jogo.cor, "#ffffff", 0.3)}, ${t.jogo.cor})`,
            borderLeft: i ? "2px solid rgba(4,10,7,0.7)" : "none",
          }}
        />
      ))}
    </div>
  );
}

/** Destaque: bandeira, a soma em número gigante e "CONTAS BRASILEIRAS NAS RANKEDS". */
function Destaque({ soma, parcial, nJogos, tamanho, alinhar }: { soma: number; parcial: boolean; nJogos: number; tamanho: number; alinhar: "center" | "flex-start" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: alinhar }}>
      <div style={{ display: "flex", alignItems: "center", gap: tamanho * 0.12 }}>
        <BandeiraBR largura={Math.round(tamanho * 0.62)} raio={Math.round(tamanho * 0.05)} />
        <NumeroGrande valor={soma} mais={parcial} tamanho={tamanho} cor={GERAL.cor} />
      </div>
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho * 0.22, lineHeight: 1, color: AMARELO, letterSpacing: 2, marginTop: tamanho * 0.1 }}>CONTAS BRASILEIRAS NAS RANKEDS</div>
      <div style={{ display: "flex", fontSize: tamanho * 0.12, color: CLARO, marginTop: tamanho * 0.05 }}>{`Contas no ranking 1v1 dos ${nJogos} jogos do Top BR`}</div>
    </div>
  );
}

/** Linha de um jogo: selo, nome e alcance, barra proporcional ao maior e o número. */
function LinhaJogo({ t, maior, s, flex }: { t: TotalJogo; maior: number; s: number; flex: boolean }) {
  const { jogo } = t;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20 * s,
        padding: `${10 * s}px ${22 * s}px`,
        borderRadius: 20 * s,
        border: `${1.5 * s}px solid rgba(255,255,255,0.14)`,
        borderLeftWidth: 7 * s,
        borderLeftColor: jogo.cor,
        backgroundColor: "rgba(4,10,7,0.62)",
        backgroundImage: `linear-gradient(90deg, ${rgba(jogo.cor, 0.22)} 0%, ${rgba(jogo.cor, 0)} 60%)`,
        boxShadow: `0 0 ${30 * s}px ${rgba(jogo.cor, 0.4)}`,
        ...(flex ? { flex: 1 } : {}),
      }}
    >
      <SeloIcone jogo={jogo} icone={iconeJogoCartao(jogo.id)} tamanho={Math.round(62 * s)} />
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, gap: 7 * s }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 * s }}>
          <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 32 * s, lineHeight: 1, color: "#ffffff", flexShrink: 0 }}>{jogo.nome}</div>
        </div>
        <div style={{ display: "flex", width: "100%", height: 12 * s, borderRadius: 6 * s, background: "rgba(255,255,255,0.08)" }}>
          <div
            style={{
              display: "flex",
              width: `${Math.max(3, (t.total / maior) * 100)}%`,
              height: "100%",
              borderRadius: 6 * s,
              background: `linear-gradient(90deg, ${jogo.cor}, ${misturar(jogo.cor, "#ffffff", 0.35)})`,
              boxShadow: `0 0 ${12 * s}px ${rgba(jogo.cor, 0.8)}`,
            }}
          />
        </div>
        <div style={{ display: "block", fontSize: 17 * s, lineHeight: 1.1, color: rgba("#ffffff", 0.7), whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.alcance}</div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", width: 150 * s, flexShrink: 0 }}>
        <NumeroGrande valor={t.total} mais={t.parcial} tamanho={64 * s} cor={jogo.cor} />
      </div>
    </div>
  );
}

function Nota({ s, parcial }: { s: number; parcial: boolean }) {
  const texto = parcial
    ? "Soma das contas por jogo (quem joga mais de um conta em cada). “+”: a coleta lê só parte do ranking, o total é maior."
    : "Soma das contas por jogo (quem joga mais de um conta em cada).";
  return <div style={{ display: "flex", fontSize: 17 * s, lineHeight: 1.3, color: rgba("#ffffff", 0.6) }}>{texto}</div>;
}

const DISPOSICAO: Record<FormatoCartao, { s: number; padding: string; destaque: number; barra: number; vao: number }> = {
  feed: { s: 1, padding: "46px 60px 32px", destaque: 176, barra: 20, vao: 10 },
  stories: { s: 1.25, padding: `${STORIES_TOPO}px 64px ${STORIES_BASE}px`, destaque: 230, barra: 26, vao: 16 },
  horizontal: { s: 1.1, padding: "56px 80px 44px", destaque: 240, barra: 26, vao: 14 },
};

export function elementoTotal(formato: FormatoCartao): ReactElement {
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const { jogos, soma, parcial, data, fontes } = dadosTotal();
  const D = DISPOSICAO[formato];
  const { s } = D;
  const maior = jogos[0]?.total ?? 1;
  const cabeca = <Cabeca jogo={GERAL} s={s} rotulo="BRASIL NAS RANKEDS" direita={data ? diaMes(data) : undefined} icone={<BandeiraBR largura={Math.round(58 * s)} raio={Math.round(5 * s)} />} />;
  if (!jogos.length) {
    return (
      <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita="">
        {cabeca}
        <div style={{ display: "flex", flex: 1, alignItems: "center", fontFamily: "Barlow, CJK", fontSize: 80 * s }}>Sem dados ainda</div>
      </Moldura>
    );
  }
  const linhas = jogos.map((t) => <LinhaJogo key={t.jogo.id} t={t} maior={maior} s={formato === "stories" ? 1.22 : formato === "horizontal" ? 1.08 : 0.94} flex={formato !== "feed"} />);
  if (formato === "horizontal") {
    return (
      <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodape(fontes, data)}>
        {cabeca}
        <div style={{ display: "flex", flex: 1, gap: 56, marginTop: 28 }}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 700, gap: 34 }}>
            <Destaque soma={soma} parcial={parcial} nJogos={jogos.length} tamanho={D.destaque} alinhar="flex-start" />
            <BarraFatias jogos={jogos} soma={soma} altura={D.barra} />
            <Nota s={1.05} parcial={parcial} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: D.vao, justifyContent: "center" }}>{linhas}</div>
        </div>
      </Moldura>
    );
  }
  return (
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodape(fontes, data, true)}>
      {cabeca}
      <div style={{ display: "flex", flexDirection: "column", flex: 1, marginTop: (formato === "stories" ? 36 : 22) * s }}>
        <Destaque soma={soma} parcial={parcial} nJogos={jogos.length} tamanho={D.destaque} alinhar="center" />
        <div style={{ display: "flex", margin: `${(formato === "stories" ? 30 : 18) * s}px 0 ${(formato === "stories" ? 34 : 18) * s}px` }}>
          <BarraFatias jogos={jogos} soma={soma} altura={D.barra} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: D.vao, justifyContent: "center" }}>{linhas}</div>
        <div style={{ display: "flex", marginTop: 12 * s }}>
          <Nota s={formato === "stories" ? 1.15 : 0.95} parcial={parcial} />
        </div>
      </div>
    </Moldura>
  );
}

export function legendaTotal(): string {
  const { jogos, soma, parcial, data, fontes } = dadosTotal();
  if (!jogos.length) return "";
  const partes = [
    `Quantos brasileiros estão nas rankeds${data ? ` (${diaMes(data)})` : ""}: ${fmt(soma)}${parcial ? "+" : ""} contas brasileiras no ranking 1v1 dos ${jogos.length} jogos que o Top BR acompanha.`,
    ...jogos.map((t) => `${t.jogo.sigla}: ${fmt(t.total)}${t.parcial ? "+" : ""} (${t.alcanceLegenda})`),
    "A soma conta contas por jogo: quem joga mais de um jogo entra em cada um.",
  ];
  if (parcial) partes.push("“+”: a coleta lê só parte do ranking desse jogo, então o total real é maior.");
  partes.push(`${rodape(fontes, data)}.`);
  return partes.join("\n");
}
