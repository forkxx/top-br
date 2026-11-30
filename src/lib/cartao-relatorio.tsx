// Cartão geral "Relatório do dia": o mais importante das últimas 24 h de todos os jogos num cartão
// só. Por jogo: a maior alta, a maior queda e o maior ganho de ELO/MMR, e quem entrou e saiu do
// top 15; no alto, o destaque geral (o jogo mais agitado e o total de posições trocadas).
//
// Usa exatamente os números do painel "Hoje" do site (resumoHoje). Jogo sem coleta de 24 h atrás
// para comparar aparece com um aviso, sem números. Desenhado pelo ImageResponse (Satori): só
// flexbox e estilos inline.

import type { ReactNode } from "react";
import { AMARELO, AvatarCartao, CAI, CLARO, IconeFaccaoCartao, Moldura, SOBE, Triangulo, nickDoCartao, rgba, tituloCartao } from "./cartoes";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { GERAL, CabecaGeral, IconeJogo, rodapeGeral, siglas } from "./cartoes-variacao";
import { faccaoVisivel } from "./faccoes";
import { recursos } from "./recursos-cartao";
import { dataHora, diaMes } from "./formato";
import { TOP_HOJE, resumoHoje, type ResumoHoje } from "./hoje";
import { JOGOS, buscarJogo } from "./jogos";
import type { Jogo, LinhaVisivel } from "./tipos";

/* ------------------------------------------------------------------ */
/* Dados                                                               */
/* ------------------------------------------------------------------ */

export interface Relatorio {
  /** Jogos com comparação de 24 h, do mais agitado para o menos agitado (a mesma ordem do painel Hoje). */
  comDados: ResumoHoje[];
  /** Jogos ainda sem 24 h de coletas para comparar. */
  semDados: ResumoHoje[];
  /** O jogo mais agitado pela pontuação do painel Hoje (só quando há mais de um jogo para comparar). */
  agitado: ResumoHoje | null;
  /** Soma das posições trocadas em todos os jogos com dados. */
  totalGiro: number;
  /** Coleta mais recente entre os jogos com dados. */
  ate: Date | null;
}

export function relatorioDoDia(): Relatorio {
  const todos = JOGOS.map((j) => resumoHoje(j.id));
  const comDados = todos.filter((r) => r.temDados).sort((a, b) => b.agitacao - a.agitacao || b.giro - a.giro);
  const semDados = todos.filter((r) => !r.temDados);
  const agitado = comDados.length > 1 && comDados[0].agitacao > 0 ? comDados[0] : null;
  const datas = comDados.map((r) => (r.ate ? new Date(r.ate).getTime() : 0)).filter(Boolean);
  return {
    comDados,
    semDados,
    agitado,
    totalGiro: comDados.reduce((s, r) => s + r.giro, 0),
    ate: datas.length ? new Date(Math.max(...datas)) : null,
  };
}

const jogoDe = (r: ResumoHoje) => buscarJogo(r.jogoId)!;

/* ------------------------------------------------------------------ */
/* Disposição por formato                                              */
/* ------------------------------------------------------------------ */

interface Disposicao {
  /** Escala da moldura (cabeçalho, título e rodapé). */
  s: number;
  /** Escala dos painéis dos jogos. */
  p: number;
  padding: string;
  px: number;
  titulo: number;
  /** O jogo fica numa coluna à esquerda (feed e 16:9) ou num cabeçalho em cima do painel (stories). */
  colunaJogo: boolean;
  /** Foto do jogador ao lado do número. */
  avatar: boolean;
  /** Nick embaixo do número, com a largura toda da célula (stories). */
  celulaEmColuna: boolean;
  /** "#81 → #75" embaixo do nick. */
  dePara: boolean;
  /** Entradas e saídas do top 15: nomes (linha ou coluna própria) ou só a contagem (feed). */
  top15: "linha" | "coluna" | "contagem";
}

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  stories: { s: 1.2, p: 1.0, padding: "92px 60px 68px", px: 60, titulo: 90, colunaJogo: false, celulaEmColuna: true, avatar: true, dePara: true, top15: "linha" },
  feed: { s: 1, p: 0.9, padding: "50px 52px 36px", px: 52, titulo: 64, colunaJogo: true, celulaEmColuna: false, avatar: false, dePara: false, top15: "contagem" },
  horizontal: { s: 1, p: 1, padding: "52px 72px 40px", px: 72, titulo: 76, colunaJogo: true, celulaEmColuna: false, avatar: true, dePara: true, top15: "coluna" },
};

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

/** Painel de vidro com a faixa da cor do jogo à esquerda. */
function painel(jogo: Jogo, p: number) {
  return {
    display: "flex",
    position: "relative" as const,
    borderRadius: 18 * p,
    border: `${Math.max(1, 1.5 * p)}px solid rgba(255,255,255,0.16)`,
    borderLeft: `${8 * p}px solid ${jogo.cor}`,
    backgroundColor: "rgba(6,20,12,0.62)",
    backgroundImage: `linear-gradient(90deg, ${rgba(jogo.cor, 0.22)} 0%, ${rgba(jogo.cor, 0.04)} 45%, rgba(255,255,255,0.02) 100%)`,
  };
}

function Avatar({ l, tamanho }: { l: LinhaVisivel; tamanho: number }) {
  // SC2 sem foto: o ícone da raça no lugar do "?" (como nos outros cartões).
  const raca = l.jogoId === "sc2" && !recursos().foto(l.fotoUrl) ? faccaoVisivel(l.jogoId, l.faccao) : "";
  if (raca) {
    return (
      <div style={{ display: "flex", width: tamanho, height: tamanho, borderRadius: tamanho, background: "#16251d", border: "2px solid #2b3d33", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <IconeFaccaoCartao jogoId={l.jogoId} faccao={raca} tamanho={Math.round(tamanho * 0.74)} />
      </div>
    );
  }
  // Sem foto, o "?" só ocuparia o espaço do nick: fica de fora.
  return recursos().foto(l.fotoUrl) ? <AvatarCartao nome={l.nick} fotoUrl={l.fotoUrl} tamanho={tamanho} /> : null;
}

/** Texto numa linha só, que corta com reticências se não couber. */
function Corta({ children, tamanho, cor = "#fff", peso = 600, familia = "Inter" }: { children: ReactNode; tamanho: number; cor?: string; peso?: number; familia?: string }) {
  return (
    <div style={{ display: "block", fontFamily: familia, fontWeight: peso, fontSize: tamanho, color: cor, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>
      {children}
    </div>
  );
}

type TipoCelula = "alta" | "queda" | "elo";

/** Uma das três células do jogo: rótulo, número grande, foto, nick e de → para. */
function Celula({ tipo, r, jogo, D }: { tipo: TipoCelula; r: ResumoHoje; jogo: Jogo; D: Disposicao }) {
  const { p } = D;
  const l = tipo === "alta" ? r.maiorAlta : tipo === "queda" ? r.maiorQueda : r.maisElo;
  const cor = tipo === "queda" ? CAI : SOBE;
  const rotulo = tipo === "alta" ? "MAIOR ALTA" : tipo === "queda" ? "MAIOR QUEDA" : `MAIS ${jogo.rating}`;
  const vazio = tipo === "alta" ? "Ninguém subiu" : tipo === "queda" ? "Ninguém caiu" : `Ninguém ganhou ${jogo.rating}`;
  const valor = l ? (tipo === "elo" ? `+${l.variacaoElo}` : `${Math.abs(l.variacaoPosicao)}`) : "";
  const dePara = l ? (tipo === "elo" ? `${l.elo - l.variacaoElo} → ${l.elo}` : `#${l.posicaoAnterior} → #${l.posicao}`) : "";
  const numero = l ? (
    <div style={{ display: "flex", alignItems: "center", gap: 4 * p, color: cor, flexShrink: 0 }}>
      {tipo === "elo" ? null : <Triangulo tamanho={24 * p} cor={cor} paraBaixo={tipo === "queda"} />}
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 50 * p, lineHeight: 1 }}>{valor}</div>
    </div>
  ) : null;
  return (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 4 * p, paddingLeft: 14 * p, borderLeft: "2px solid rgba(255,255,255,0.12)" }}>
      <div style={{ display: "flex", fontFamily: "Inter", fontWeight: 700, fontSize: 15 * p, letterSpacing: 1, color: cor }}>{rotulo}</div>
      {l && D.celulaEmColuna ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 * p, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 * p }}>
            {numero}
            {D.avatar ? <Avatar l={l} tamanho={40 * p} /> : null}
          </div>
          <Corta tamanho={25 * p}>{nickDoCartao(l.nick)}</Corta>
          {D.dePara ? <Corta tamanho={17 * p} cor={CLARO} peso={500}>{dePara}</Corta> : null}
        </div>
      ) : l ? (
        <div style={{ display: "flex", alignItems: "center", gap: 12 * p, minWidth: 0 }}>
          {numero}
          {D.avatar ? <Avatar l={l} tamanho={44 * p} /> : null}
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 3 * p }}>
            <Corta tamanho={22 * p}>{nickDoCartao(l.nick)}</Corta>
            {D.dePara ? <Corta tamanho={16 * p} cor={CLARO} peso={500}>{dePara}</Corta> : null}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", fontSize: 20 * p, color: rgba("#ffffff", 0.6), height: 50 * p, alignItems: "center" }}>{vazio}</div>
      )}
    </div>
  );
}

/** "Tunison #4, Zequinha #16 → #14": nomes de quem entrou ou saiu do top 15. */
const nomesEntraram = (r: ResumoHoje) => r.entraram.map((l) => `${nickDoCartao(l.nick)} #${l.posicao}`).join(", ");
const nomesSairam = (r: ResumoHoje) => r.sairam.map((x) => `${nickDoCartao(x.nick)} ${x.agora === null ? "(fora)" : `#${x.agora}`}`).join(", ");

function IconeSeta({ entrou, tamanho, cor }: { entrou: boolean; tamanho: number; cor: string }) {
  const d = entrou ? "M10 17l5-5-5-5M15 12H3M14 3h6v18h-6" : "M14 17l5-5-5-5M19 12H7M10 3H4v18h6";
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d={d} fill="none" stroke={cor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Uma linha "Entraram: …" ou "Saíram: …", cortada se for longa. */
function LinhaTop({ entrou, texto, p, emLinha }: { entrou: boolean; texto: string; p: number; emLinha: boolean }) {
  const cor = entrou ? SOBE : CAI;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 * p, minWidth: 0, ...(emLinha ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 } : {}) }}>
      <IconeSeta entrou={entrou} tamanho={20 * p} cor={cor} />
      <div style={{ display: "flex", fontWeight: 700, fontSize: 17 * p, color: cor, flexShrink: 0 }}>{entrou ? "Entraram:" : "Saíram:"}</div>
      <Corta tamanho={18 * p} peso={500}>{texto}</Corta>
    </div>
  );
}

const SemMudancaTop = ({ p, curto }: { p: number; curto: boolean }) => (
  <div style={{ display: "flex", fontSize: 17 * p, color: rgba("#ffffff", 0.6) }}>{curto ? "Sem entradas nem saídas" : `Top ${TOP_HOJE} sem entradas nem saídas`}</div>
);

/** Bloco de entradas e saídas do top 15, em linha (stories) ou em coluna (16:9). */
function Top15({ r, p, emLinha }: { r: ResumoHoje; p: number; emLinha: boolean }) {
  if (!r.entraram.length && !r.sairam.length) return <SemMudancaTop p={p} curto={!emLinha} />;
  return (
    <div style={{ display: "flex", flexDirection: emLinha ? "row" : "column", gap: (emLinha ? 18 : 8) * p, minWidth: 0, width: "100%" }}>
      {r.entraram.length ? <LinhaTop entrou texto={nomesEntraram(r)} p={p} emLinha={emLinha} /> : null}
      {r.sairam.length ? <LinhaTop entrou={false} texto={nomesSairam(r)} p={p} emLinha={emLinha} /> : null}
    </div>
  );
}

/** Contagem compacta do feed: "+2 / −2 no top 15". */
function ContagemTop({ r, p }: { r: ResumoHoje; p: number }) {
  if (!r.entraram.length && !r.sairam.length) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 * p, fontSize: 15 * p, fontWeight: 700 }}>
      {r.entraram.length ? <div style={{ display: "flex", color: SOBE }}>{`+${r.entraram.length}`}</div> : null}
      {r.sairam.length ? <div style={{ display: "flex", color: CAI }}>{`−${r.sairam.length}`}</div> : null}
      <div style={{ display: "flex", color: CLARO, fontWeight: 500 }}>{`top ${TOP_HOJE}`}</div>
    </div>
  );
}

/** Painel de um jogo com dados. */
function PainelJogo({ r, D, maximo }: { r: ResumoHoje; D: Disposicao; maximo: number }) {
  const { p } = D;
  const jogo = jogoDe(r);
  const celulas = (
    <div style={{ display: "flex", flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 14 * p }}>
      <Celula tipo="alta" r={r} jogo={jogo} D={D} />
      <Celula tipo="queda" r={r} jogo={jogo} D={D} />
      <Celula tipo="elo" r={r} jogo={jogo} D={D} />
    </div>
  );
  const giro = `${r.giro} ${r.giro === 1 ? "posição trocada" : "posições trocadas"}`;
  if (!D.colunaJogo) {
    // Stories: cabeçalho do jogo em cima, células no meio e o top 15 embaixo.
    return (
      <div style={{ ...painel(jogo, p), flexDirection: "column", flexGrow: 1, flexShrink: 1, flexBasis: 0, maxHeight: maximo, padding: `${12 * p}px ${20 * p}px`, gap: 8 * p, justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 * p }}>
          <IconeJogo jogo={jogo} tamanho={40 * p} />
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 32 * p, lineHeight: 1, letterSpacing: 0.5 }}>{jogo.nome.toUpperCase()}</div>
          <div style={{ display: "flex", flex: 1 }} />
          <div style={{ display: "flex", fontSize: 16 * p, color: CLARO }}>{giro}</div>
        </div>
        {celulas}
        <div style={{ display: "flex", minWidth: 0, borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 8 * p }}>
          <Top15 r={r} p={p} emLinha />
        </div>
      </div>
    );
  }
  // Feed e 16:9: o jogo numa coluna à esquerda, as células ao lado (e no 16:9, o top 15 no fim).
  const larguraJogo = (D.top15 === "coluna" ? 210 : 150) * p;
  return (
    <div style={{ ...painel(jogo, p), flexGrow: 1, flexShrink: 1, flexBasis: 0, maxHeight: maximo, alignItems: "center", padding: `${10 * p}px ${18 * p}px`, gap: 16 * p }}>
      <div style={{ display: "flex", flexDirection: "column", width: larguraJogo, flexShrink: 0, gap: 5 * p }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 * p }}>
          <IconeJogo jogo={jogo} tamanho={42 * p} />
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 34 * p, lineHeight: 1 }}>{jogo.sigla.toUpperCase()}</div>
        </div>
        <div style={{ display: "flex", fontSize: 15 * p, color: CLARO }}>{`${r.giro} trocas`}</div>
        {D.top15 === "contagem" ? <ContagemTop r={r} p={p} /> : null}
      </div>
      {celulas}
      {D.top15 === "coluna" ? (
        <div style={{ display: "flex", width: 420 * p, flexShrink: 0, minWidth: 0, paddingLeft: 16 * p, borderLeft: "2px solid rgba(255,255,255,0.12)", flexDirection: "column", gap: 6 * p }}>
          <div style={{ display: "flex", fontWeight: 700, fontSize: 15 * p, letterSpacing: 1, color: AMARELO }}>{`TOP ${TOP_HOJE}`}</div>
          <Top15 r={r} p={p} emLinha={false} />
        </div>
      ) : null}
    </div>
  );
}

/** Painel compacto de um jogo sem 24 h de coletas: só o aviso. */
function PainelSemDados({ r, D, altura }: { r: ResumoHoje; D: Disposicao; altura: number }) {
  const { p } = D;
  const jogo = jogoDe(r);
  const texto = r.primeiraColeta
    ? `Ainda sem 24 h de coletas para comparar (primeira coleta em ${dataHora(new Date(r.primeiraColeta))})`
    : "Sem dados ainda";
  return (
    <div style={{ ...painel(jogo, p), height: altura, flexShrink: 0, alignItems: "center", padding: `0 ${18 * p}px`, gap: 14 * p, opacity: 0.85 }}>
      <IconeJogo jogo={jogo} tamanho={34 * p} />
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 28 * p, lineHeight: 1, flexShrink: 0 }}>{D.colunaJogo ? jogo.sigla.toUpperCase() : jogo.nome.toUpperCase()}</div>
      <Corta tamanho={17 * p} cor={CLARO} peso={500}>{texto}</Corta>
    </div>
  );
}

/** Faixa do destaque geral: o jogo mais agitado e o total de posições trocadas. */
function Destaque({ rel, s, compacto }: { rel: Relatorio; s: number; compacto: boolean }) {
  const a = rel.agitado;
  const jogo = a ? jogoDe(a) : GERAL;
  const n = rel.comDados.length;
  const total = `${rel.totalGiro} posições trocadas ${n === 1 ? `em ${jogoDe(rel.comDados[0]).nome}` : `nos ${n} jogos`}`;
  return (
    <div style={{ ...painel(jogo, s), borderLeft: `${8 * s}px solid ${AMARELO}`, alignItems: "center", gap: 16 * s, padding: `${(compacto ? 10 : 14) * s}px ${20 * s}px`, marginBottom: 12 * s }}>
      {a ? <IconeJogo jogo={jogo} tamanho={(compacto ? 44 : 56) * s} /> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 4 * s, flexGrow: 1, minWidth: 0 }}>
        <div style={{ display: "flex", fontWeight: 700, fontSize: 15 * s, letterSpacing: 1.5, color: AMARELO }}>{a ? "MAIS AGITADO DO DIA" : "MOVIMENTO DO DIA"}</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 * s, flexWrap: "wrap" }}>
          {a ? <div style={{ display: "flex", fontFamily: "Barlow", fontSize: (compacto ? 34 : 42) * s, lineHeight: 1 }}>{jogo.nome}</div> : null}
          {a ? <div style={{ display: "flex", fontSize: (compacto ? 19 : 22) * s, color: CLARO }}>{`${a.giro} posições trocadas`}</div> : null}
          {a ? null : <div style={{ display: "flex", fontFamily: "Barlow", fontSize: (compacto ? 34 : 42) * s, lineHeight: 1 }}>{total}</div>}
        </div>
      </div>
      {a ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: (compacto ? 40 : 50) * s, lineHeight: 1, color: AMARELO }}>{rel.totalGiro}</div>
          <div style={{ display: "flex", fontSize: 15 * s, color: CLARO }}>{`trocas nos ${n} jogos`}</div>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cartão                                                              */
/* ------------------------------------------------------------------ */

export function elementoRelatorio(formato: FormatoCartao) {
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s, p } = D;
  const rel = relatorioDoDia();
  const jogosCom = rel.comDados.map(jogoDe);
  const data = rel.ate ? diaMes(rel.ate) : "";
  const rodape = rodapeGeral(jogosCom.length ? jogosCom : rel.semDados.map(jogoDe));

  const titulo =
    formato === "stories" ? (
      <div style={{ display: "flex", flexDirection: "column", margin: `${16 * s}px 0 ${12 * s}px` }}>
        {tituloCartao("Relatório do dia", D.titulo, GERAL, "0")}
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: D.titulo * 0.5, lineHeight: 1, color: AMARELO, marginTop: 8 * s }}>
          {`O que mudou nos rankings BR · ${data}`}
        </div>
      </div>
    ) : (
      <div style={{ display: "flex", alignItems: "baseline", gap: 18 * s, margin: `${14 * s}px 0 ${12 * s}px` }}>
        {tituloCartao("Relatório do dia", D.titulo, GERAL, "0")}
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: D.titulo * 0.5, lineHeight: 1, color: AMARELO }}>{data}</div>
      </div>
    );

  let corpo: ReactNode;
  if (!rel.comDados.length) {
    corpo = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 18 * s }}>
        <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 64 * s, lineHeight: 1.05 }}>Ainda sem 24 h de histórico</div>
        <div style={{ display: "flex", fontSize: 30 * s, color: CLARO, lineHeight: 1.35 }}>O relatório aparece quando os jogos tiverem coletas de 24 h atrás para comparar.</div>
      </div>
    );
  } else {
    // Os painéis dividem a altura que sobra (até um máximo); jogo sem dados ganha um painel baixo, só com o aviso.
    const gap = (formato === "stories" ? 9 : 10) * s;
    const alturaSem = 56 * p;
    const maximo = { stories: 300, feed: 140, horizontal: 150 }[formato] * p;
    corpo = (
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap }}>
        {rel.comDados.map((r) => (
          <PainelJogo key={r.jogoId} r={r} D={D} maximo={maximo} />
        ))}
        {rel.semDados.map((r) => (
          <PainelSemDados key={r.jogoId} r={r} D={D} altura={alturaSem} />
        ))}
      </div>
    );
  }

  return (
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodape}>
      <CabecaGeral jogos={jogosCom} s={s} direita="ÚLTIMAS 24 H" />
      {titulo}
      {rel.comDados.length ? <Destaque rel={rel} s={s} compacto /> : null}
      {corpo}
    </Moldura>
  );
}

/* ------------------------------------------------------------------ */
/* Legenda                                                             */
/* ------------------------------------------------------------------ */

export function legendaRelatorio(): string {
  const rel = relatorioDoDia();
  if (!rel.comDados.length) return "Os rankings do Top BR ainda não têm 24 horas de coletas para comparar. O relatório do dia aparece em breve.";
  const partes = [`📋 Relatório do dia do Top BR: o que mudou nos rankings brasileiros nas últimas 24 horas${rel.ate ? ` (até ${dataHora(rel.ate)})` : ""}.`];
  const n = rel.comDados.length;
  if (rel.agitado) {
    partes.push(`🔥 Mais agitado: ${jogoDe(rel.agitado).nome}, com ${rel.agitado.giro} posições trocadas. No total, foram ${rel.totalGiro} posições trocadas nos ${n} jogos.`);
  } else {
    partes.push(`🔁 ${rel.totalGiro} posições trocadas ${n === 1 ? `em ${jogoDe(rel.comDados[0]).nome}` : `nos ${n} jogos`}.`);
  }
  for (const r of rel.comDados) {
    const jogo = jogoDe(r);
    const linhas = [`\n🎮 ${jogo.nome}`];
    const { maiorAlta: a, maiorQueda: q, maisElo: e } = r;
    linhas.push(a ? `📈 Maior alta: ${a.nick}, #${a.posicaoAnterior} → #${a.posicao} (subiu ${a.variacaoPosicao})` : "📈 Ninguém subiu");
    linhas.push(q ? `📉 Maior queda: ${q.nick}, #${q.posicaoAnterior} → #${q.posicao} (caiu ${-q.variacaoPosicao})` : "📉 Ninguém caiu");
    linhas.push(e ? `⚡ Mais ${jogo.rating}: ${e.nick}, +${e.variacaoElo} (${e.elo - e.variacaoElo} → ${e.elo})` : `⚡ Ninguém ganhou ${jogo.rating}`);
    if (r.entraram.length) linhas.push(`↗️ Entraram no top ${TOP_HOJE}: ${r.entraram.map((l) => `${l.nick} (#${l.posicao})`).join(", ")}`);
    if (r.sairam.length) linhas.push(`↘️ Saíram do top ${TOP_HOJE}: ${r.sairam.map((x) => `${x.nick} (${x.agora === null ? "fora do ranking" : `#${x.agora}`})`).join(", ")}`);
    if (!r.entraram.length && !r.sairam.length) linhas.push(`Top ${TOP_HOJE} sem entradas nem saídas.`);
    partes.push(linhas.join("\n"));
  }
  if (rel.semDados.length) partes.push(`\nAinda sem 24 h de histórico para comparar: ${siglas(rel.semDados.map(jogoDe))}.`);
  const rodape = rodapeGeral(rel.comDados.map(jogoDe));
  if (rodape) partes.push(`\n${rodape}.`);
  return partes.join("\n");
}
