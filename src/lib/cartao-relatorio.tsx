// Cartão geral "Relatório do dia": o mais importante das últimas 24 h de todos os jogos num cartão
// só, no visual do cartão "Brasil no mundial" (fundo escuro com partículas, painéis com borda e
// brilho na cor do jogo, selo do jogo). Por jogo: a maior alta, a maior queda e o maior ganho de
// ELO/MMR, com foto, nick e de → para, e pílulas com quem entrou e saiu do top 15.
//
// Usa exatamente os números do painel "Hoje" do site (resumoHoje). Jogo sem coleta de 24 h atrás
// para comparar aparece com um aviso, sem números. Desenhado pelo ImageResponse (Satori): só
// flexbox e estilos inline.

import type { ReactNode } from "react";
import { AMARELO, AvatarCartao, BandeiraBR, CAI, CLARO, IconeFaccaoCartao, Moldura, SOBE, Triangulo, nickDoCartao, rgba } from "./cartoes";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { FundoMundial, MarcaDagua, SeloJogo, estiloPainel } from "./cartao-mundial";
import { GERAL, rodapeGeral, siglas } from "./cartoes-variacao";
import { faccaoVisivel } from "./faccoes";
import { recursos } from "./recursos-cartao";
import { dataHora, diaMes } from "./formato";
import { TOP_HOJE, resumoHoje, type ResumoHoje } from "./hoje";
import { infoDoSnapshot } from "./dados";
import { JOGOS, buscarJogo } from "./jogos";
import { rankingVisivel, snapshotAtual, snapshotInicioPeriodo } from "./ranking";
import type { Jogo, LinhaVisivel } from "./tipos";

/* ------------------------------------------------------------------ */
/* Dados                                                               */
/* ------------------------------------------------------------------ */

export interface Relatorio {
  /** Jogos com comparação de 24 h, do mais agitado para o menos agitado (a mesma ordem do painel Hoje). */
  comDados: ResumoHoje[];
  /** Jogos ainda sem 24 h de coletas para comparar. */
  semDados: ResumoHoje[];
  /** Soma das posições trocadas em todos os jogos com dados. */
  totalGiro: number;
  /** Coleta mais recente entre os jogos com dados. */
  ate: Date | null;
}

export function relatorioDoDia(): Relatorio {
  const todos = JOGOS.map((j) => resumoHoje(j.id));
  const comDados = todos.filter((r) => r.temDados).sort((a, b) => b.agitacao - a.agitacao || b.giro - a.giro);
  const semDados = todos.filter((r) => !r.temDados);
  const datas = comDados.map((r) => (r.ate ? new Date(r.ate).getTime() : 0)).filter(Boolean);
  return {
    comDados,
    semDados,
    totalGiro: comDados.reduce((s, r) => s + r.giro, 0),
    ate: datas.length ? new Date(Math.max(...datas)) : null,
  };
}

const jogoDe = (r: ResumoHoje) => buscarJogo(r.jogoId)!;

/** O #1 BR do jogo agora, com o ELO/MMR ganho ou perdido nas 24 h (null se ele não tem histórico). */
export function liderDoDia(r: ResumoHoje): { l: LinhaVisivel; variacao: number | null } | null {
  const l = rankingVisivel(r.jogoId, "24h")[0];
  if (!l) return null;
  return { l, variacao: l.novo || l.semHistorico ? null : l.variacaoElo };
}

/** Faixas mundiais do relatório. */
export const FAIXAS_RELATORIO = [100, 500] as const;

export interface FaixaMundialDia {
  ate: number;
  total: number;
  /** Quantos brasileiros a mais (ou a menos) que na coleta de 24 h atrás; null sem comparação (outra temporada ou sem posição antes). */
  variacao: number | null;
}

/** Brasileiros no top 100 e top 500 mundial agora e a variação desde a coleta usada nas 24 h. Vazio se a fonte não informa a posição mundial. */
export function mundialDoDia(r: ResumoHoje): FaixaMundialDia[] {
  const atual = snapshotAtual(r.jogoId);
  const posicoes = (entradas: { posicaoMundial?: number | null }[]) => entradas.map((e) => e.posicaoMundial).filter((n): n is number => typeof n === "number" && n > 0);
  const agora = atual ? posicoes(atual.entradas) : [];
  if (!agora.length) return [];
  const inicio = r.temDados ? snapshotInicioPeriodo(r.jogoId, "24h") : undefined;
  const mesma = inicio && atual && infoDoSnapshot(inicio.id)?.temporada === infoDoSnapshot(atual.id)?.temporada;
  const antes = mesma ? posicoes(inicio.entradas) : [];
  return FAIXAS_RELATORIO.map((ate) => {
    const total = agora.filter((n) => n <= ate).length;
    return { ate, total, variacao: antes.length ? total - antes.filter((n) => n <= ate).length : null };
  });
}

/* ------------------------------------------------------------------ */
/* Disposição por formato                                              */
/* ------------------------------------------------------------------ */

interface Disposicao {
  /** Escala da moldura (cabeçalho, título e rodapé). */
  s: number;
  /** Escala dos painéis dos jogos. */
  p: number;
  padding: string;
  titulo: number;
  vao: number;
  /** Nick embaixo do número, com a largura toda da célula (stories). */
  celulaEmColuna: boolean;
  /** "#81 → #75" embaixo do nick. */
  dePara: boolean;
  /** Pílulas do top 15 numa linha embaixo das células, ou numa coluna à direita (16:9). */
  pilulas: "linha" | "coluna";
  /** Mostra "Top 15 sem entradas nem saídas" quando nada mudou (no feed some, para caber). */
  avisoSemMudanca: boolean;
  /** Quantas pílulas cabem em cada lado (entraram / saíram) antes do "+N". */
  maxPilulas: number;
}

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  stories: { s: 1.25, p: 1.12, padding: "110px 60px 80px", titulo: 104, vao: 18, celulaEmColuna: true, dePara: true, pilulas: "linha", maxPilulas: 2, avisoSemMudanca: true },
  feed: { s: 1, p: 0.84, padding: "42px 52px 28px", titulo: 60, vao: 9, celulaEmColuna: false, dePara: false, pilulas: "linha", maxPilulas: 2, avisoSemMudanca: false },
  horizontal: { s: 1.1, p: 0.86, padding: "44px 72px 30px", titulo: 76, vao: 9, celulaEmColuna: false, dePara: true, pilulas: "coluna", maxPilulas: 2, avisoSemMudanca: true },
};

/* ------------------------------------------------------------------ */
/* Peças                                                               */
/* ------------------------------------------------------------------ */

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
  return <AvatarCartao nome={l.nick} fotoUrl={l.fotoUrl} tamanho={tamanho} />;
}

/** Texto numa linha só, que corta com reticências se não couber. */
function Corta({ children, tamanho, cor = "#fff", peso = 600 }: { children: ReactNode; tamanho: number; cor?: string; peso?: number }) {
  return (
    <div style={{ display: "block", fontFamily: "Inter", fontWeight: peso, fontSize: tamanho, color: cor, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>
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
      {tipo === "elo" ? null : <Triangulo tamanho={22 * p} cor={cor} paraBaixo={tipo === "queda"} />}
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 46 * p, lineHeight: 1, textShadow: `0 0 ${14 * p}px ${rgba(cor, 0.55)}` }}>{valor}</div>
    </div>
  ) : null;
  return (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 4 * p }}>
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 19 * p, letterSpacing: 1.5 * p, color: CLARO }}>{rotulo}</div>
      {/* Barra fina na cor da célula, como as barras das faixas do Brasil no mundial. */}
      <div style={{ display: "flex", width: "100%", height: 4 * p, borderRadius: 9, background: "rgba(255,255,255,.1)" }}>
        <div style={{ display: "flex", width: l ? "38%" : "0%", height: 4 * p, borderRadius: 9, background: cor, boxShadow: `0 0 ${8 * p}px ${cor}` }} />
      </div>
      {l && D.celulaEmColuna ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 * p, minWidth: 0, marginTop: 2 * p }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 * p }}>
            {numero}
            <Avatar l={l} tamanho={40 * p} />
          </div>
          <Corta tamanho={24 * p}>{nickDoCartao(l.nick)}</Corta>
          {D.dePara ? <Corta tamanho={17 * p} cor={CLARO} peso={500}>{dePara}</Corta> : null}
        </div>
      ) : l ? (
        <div style={{ display: "flex", alignItems: "center", gap: 10 * p, minWidth: 0, marginTop: 2 * p }}>
          {numero}
          <Avatar l={l} tamanho={42 * p} />
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0, gap: 3 * p }}>
            <Corta tamanho={21 * p}>{nickDoCartao(l.nick)}</Corta>
            {D.dePara ? <Corta tamanho={16 * p} cor={CLARO} peso={500}>{dePara}</Corta> : null}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", fontSize: 19 * p, color: rgba("#ffffff", 0.55), height: 46 * p, alignItems: "center" }}>{vazio}</div>
      )}
    </div>
  );
}

function IconeSeta({ entrou, tamanho, cor }: { entrou: boolean; tamanho: number; cor: string }) {
  const d = entrou ? "M10 17l5-5-5-5M15 12H3M14 3h6v18h-6" : "M14 17l5-5-5-5M19 12H7M10 3H4v18h6";
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <path d={d} fill="none" stroke={cor} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Pílula de quem entrou (verde) ou saiu (vermelho) do top 15: seta, nick e a posição de agora. */
function Pilula({ entrou, nick, posicao, p, maxLargura }: { entrou: boolean; nick: string; posicao: string; p: number; maxLargura: number }) {
  const cor = entrou ? SOBE : CAI;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 7 * p,
        height: 34 * p,
        padding: `0 ${13 * p}px 0 ${9 * p}px`,
        borderRadius: 999,
        border: `${1.5 * p}px solid ${rgba(cor, 0.75)}`,
        background: rgba(cor, 0.14),
        boxShadow: `0 0 ${12 * p}px ${rgba(cor, 0.3)}`,
        maxWidth: maxLargura,
        minWidth: 0,
        flexShrink: 1,
      }}
    >
      <IconeSeta entrou={entrou} tamanho={18 * p} cor={cor} />
      <div style={{ display: "block", fontWeight: 700, fontSize: 18 * p, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", flexShrink: 1, minWidth: 0 }}>{nick}</div>
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 19 * p, color: cor, flexShrink: 0 }}>{posicao}</div>
    </div>
  );
}

/** "+2": as pílulas que não couberam. */
function Mais({ n, p, cor }: { n: number; p: number; cor: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: 34 * p, padding: `0 ${11 * p}px`, borderRadius: 999, border: `${1.5 * p}px solid ${rgba(cor, 0.5)}`, fontFamily: "Barlow", fontSize: 19 * p, color: cor, flexShrink: 0 }}>
      {`+${n}`}
    </div>
  );
}

/** As pílulas do jogo (quem entrou e quem saiu do top 15), ou o aviso de que nada mudou. */
function Pilulas({ r, D, emColuna, largura }: { r: ResumoHoje; D: Disposicao; emColuna: boolean; largura: number }) {
  const { p, maxPilulas: max } = D;
  if (!r.entraram.length && !r.sairam.length) {
    if (!D.avisoSemMudanca) return null;
    return <div style={{ display: "flex", fontSize: 17 * p, color: rgba("#ffffff", 0.55) }}>{emColuna ? "Sem entradas nem saídas" : `Top ${TOP_HOJE} sem entradas nem saídas`}</div>;
  }
  const entraram = r.entraram.map((l) => ({ nick: nickDoCartao(l.nick), posicao: `#${l.posicao}` }));
  const sairam = r.sairam.map((x) => ({ nick: nickDoCartao(x.nick), posicao: x.agora === null ? "fora" : `#${x.agora}` }));
  const lados = [
    { entrou: true, itens: entraram },
    { entrou: false, itens: sairam },
  ].filter((x) => x.itens.length);
  const vao = 8 * p;
  const larguraMais = 46 * p;
  if (emColuna) {
    // 16:9: entraram e saíram lado a lado, até duas pílulas em cada (o "+N" vai ao lado da última).
    const w = Math.floor((largura - (lados.length - 1) * vao) / lados.length);
    return (
      <div style={{ display: "flex", gap: vao, width: "100%" }}>
        {lados.map((x) => {
          const vis = x.itens.slice(0, max);
          const resto = x.itens.length - vis.length;
          return (
            <div key={String(x.entrou)} style={{ display: "flex", flexDirection: "column", gap: vao, width: w }}>
              {vis.map((i, k) => {
                const ultima = k === vis.length - 1 && resto > 0;
                return (
                  <div key={i.nick + k} style={{ display: "flex", gap: 6 * p, alignItems: "center" }}>
                    <Pilula entrou={x.entrou} nick={i.nick} posicao={i.posicao} p={p} maxLargura={ultima ? w - larguraMais - 6 * p : w} />
                    {ultima ? <Mais n={resto} p={p} cor={x.entrou ? SOBE : CAI} /> : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    );
  }
  // Feed e stories: uma linha só; cada pílula ganha uma parte igual da largura.
  const naLinha = lados.reduce((a, x) => a + Math.min(max, x.itens.length), 0);
  const mais = lados.filter((x) => x.itens.length > max).length;
  const maxLargura = Math.floor((largura - mais * (larguraMais + vao) - (naLinha - 1) * vao - (lados.length - 1) * vao) / naLinha);
  return (
    <div style={{ display: "flex", gap: vao, minWidth: 0, width: "100%" }}>
      {lados.map((x) => (
        <div key={String(x.entrou)} style={{ display: "flex", alignItems: "center", gap: vao, minWidth: 0 }}>
          {x.itens.slice(0, max).map((i, k) => (
            <Pilula key={i.nick + k} entrou={x.entrou} nick={i.nick} posicao={i.posicao} p={p} maxLargura={maxLargura} />
          ))}
          {x.itens.length > max ? <Mais n={x.itens.length - max} p={p} cor={x.entrou ? SOBE : CAI} /> : null}
        </div>
      ))}
    </div>
  );
}

/** "▲14" / "▼8" / "=" na cor da alta ou da queda, em Barlow. */
function SetaVariacao({ v, p, tamanho }: { v: number | null; p: number; tamanho: number }) {
  if (v === null) return null;
  const cor = v > 0 ? SOBE : v < 0 ? CAI : rgba("#ffffff", 0.5);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 3 * p, color: cor, flexShrink: 0 }}>
      {v !== 0 ? <Triangulo tamanho={tamanho * 0.5} cor={cor} paraBaixo={v < 0} /> : null}
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: tamanho, lineHeight: 1 }}>{v === 0 ? "=" : String(Math.abs(v))}</div>
    </div>
  );
}

/** Coluna do jogo: selo e o líder (#1 BR) com foto, nick e o ELO/MMR ganho ou perdido no dia. */
function LateralJogo({ r, jogo, p, largura }: { r: ResumoHoje; jogo: Jogo; p: number; largura: number }) {
  const lider = liderDoDia(r);
  return (
    <div style={{ display: "flex", flexDirection: "column", width: largura, flexShrink: 0, gap: 8 * p }}>
      <SeloJogo jogo={jogo} s={p * 0.78} />
      {lider ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 * p, minWidth: 0, width: largura }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 * p }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 19 * p, letterSpacing: 1.5 * p, color: AMARELO }}>LÍDER</div>
            <BandeiraBR largura={Math.round(22 * p)} raio={2 * p} />
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 * p, maxWidth: largura, minWidth: 0 }}>
            <Avatar l={lider.l} tamanho={28 * p} />
            <Corta tamanho={16 * p}>{nickDoCartao(lider.l.nick)}</Corta>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 5 * p }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 28 * p, lineHeight: 1, color: "#fff" }}>{String(lider.l.elo)}</div>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 15 * p, letterSpacing: 1, color: CLARO }}>{jogo.rating}</div>
          </div>
          {lider.variacao ? <SetaVariacao v={lider.variacao} p={p} tamanho={22 * p} /> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Brasileiros no top 100 e no top 500 mundial, com a seta da variação no dia. */
function MundialDia({ r, p }: { r: ResumoHoje; p: number }) {
  const faixas = mundialDoDia(r);
  if (!faixas.length) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 * p }}>
      {faixas.map((f) => (
        <div
          key={f.ate}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 9 * p,
            height: 36 * p,
            padding: `0 ${14 * p}px`,
            borderRadius: 999,
            border: `${1.5 * p}px solid rgba(255,255,255,0.22)`,
            background: "rgba(255,255,255,0.07)",
          }}
        >
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 19 * p, letterSpacing: 1.5 * p, color: CLARO }}>{`TOP ${f.ate} MUNDIAL`}</div>
          <BandeiraBR largura={Math.round(26 * p)} raio={3 * p} />
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 26 * p, lineHeight: 1, color: "#fff" }}>{String(f.total)}</div>
          <SetaVariacao v={f.variacao} p={p} tamanho={19 * p} />
        </div>
      ))}
    </div>
  );
}

/** Painel de um jogo com dados. */
function PainelJogo({ r, D, largura }: { r: ResumoHoje; D: Disposicao; largura: number }) {
  const { p } = D;
  const jogo = jogoDe(r);
  const pad = 22 * p;
  const lateral = 128 * p;
  const vao = 18 * p;
  const colunaPilulas = D.pilulas === "coluna" ? 440 * p : 0;
  const larguraCelulas = largura - 2 * pad - lateral - 2 * p - 2 * vao - (colunaPilulas ? colunaPilulas + vao : 0);
  return (
    <div style={{ ...estiloPainel(jogo, p), alignItems: "flex-start", padding: `${14 * p}px ${pad}px`, gap: vao }}>
      <MarcaDagua jogo={jogo} tamanho={230 * p} direita={-40 * p} topo={-30 * p} />
      <LateralJogo r={r} jogo={jogo} p={p} largura={lateral} />
      {/* Separador entre a coluna do jogo e as células. */}
      <div style={{ display: "flex", width: 2 * p, alignSelf: "stretch", margin: `${4 * p}px 0`, borderRadius: 2, background: "rgba(255,255,255,0.16)", flexShrink: 0 }} />
      <div style={{ display: "flex", flexDirection: "column", width: larguraCelulas, gap: 12 * p }}>
        <div style={{ display: "flex", gap: 18 * p, width: larguraCelulas }}>
          <Celula tipo="alta" r={r} jogo={jogo} D={D} />
          <Celula tipo="queda" r={r} jogo={jogo} D={D} />
          <Celula tipo="elo" r={r} jogo={jogo} D={D} />
        </div>
        {D.pilulas === "linha" ? <Pilulas r={r} D={D} emColuna={false} largura={larguraCelulas} /> : null}
        <MundialDia r={r} p={p} />
      </div>
      {colunaPilulas ? (
        <div style={{ display: "flex", flexDirection: "column", width: colunaPilulas, gap: 6 * p }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 19 * p, letterSpacing: 1.5 * p, color: CLARO }}>{`TOP ${TOP_HOJE}`}</div>
          <Pilulas r={r} D={D} emColuna largura={colunaPilulas} />
        </div>
      ) : null}
    </div>
  );
}

/** Painel compacto de um jogo sem 24 h de coletas: só o aviso. */
function PainelSemDados({ r, D }: { r: ResumoHoje; D: Disposicao }) {
  const { p } = D;
  const jogo = jogoDe(r);
  const texto = r.primeiraColeta
    ? `Ainda sem 24 h de coletas para comparar (primeira coleta em ${dataHora(new Date(r.primeiraColeta))})`
    : "Sem dados ainda";
  return (
    <div style={{ ...estiloPainel(jogo, p), alignItems: "center", padding: `${10 * p}px ${22 * p}px`, gap: 16 * p, opacity: 0.85 }}>
      <SeloJogo jogo={jogo} s={p * 0.66} />
      <Corta tamanho={18 * p} cor={CLARO} peso={500}>{texto}</Corta>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cartão                                                              */
/* ------------------------------------------------------------------ */

export function elementoRelatorio(formato: FormatoCartao) {
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s } = D;
  const px = parseInt(D.padding.split(" ")[1], 10);
  const util = dim.largura - 2 * px;
  const rel = relatorioDoDia();
  const jogos = [...rel.comDados, ...rel.semDados].map(jogoDe);
  const data = rel.ate ? diaMes(rel.ate) : "";

  const cabecalho = (
    <div style={{ display: "flex", alignItems: "center", gap: 14 * s }}>
      <div style={{ display: "flex", flex: 1, fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 }}>ÚLTIMAS 24 H</div>
      {data ? <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 30 * s, color: CLARO }}>{data}</div> : null}
    </div>
  );
  const corpo: ReactNode = rel.comDados.length ? (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: D.vao }}>
      {rel.comDados.map((r) => (
        <PainelJogo key={r.jogoId} r={r} D={D} largura={util} />
      ))}
      {rel.semDados.map((r) => (
        <PainelSemDados key={r.jogoId} r={r} D={D} />
      ))}
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 18 * s }}>
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 64 * s, lineHeight: 1.05 }}>Ainda sem 24 h de histórico</div>
      <div style={{ display: "flex", fontSize: 30 * s, color: CLARO, lineHeight: 1.35 }}>O relatório aparece quando os jogos tiverem coletas de 24 h atrás para comparar.</div>
    </div>
  );

  return (
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita="">
      <FundoMundial formato={formato === "horizontal" ? "feed" : formato} largura={dim.largura} altura={dim.altura} jogos={jogos} />
      {cabecalho}
      <div style={{ display: "flex", height: (formato === "stories" ? 40 : 22) * s }} />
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
  const n = rel.comDados.length;
  const partes = [`📋 Relatório do dia do Top BR: o que mudou nos rankings brasileiros nas últimas 24 horas${rel.ate ? ` (até ${dataHora(rel.ate)})` : ""}.`];
  partes.push(`🔁 ${rel.totalGiro} posições trocadas ${n === 1 ? `em ${jogoDe(rel.comDados[0]).nome}` : `nos ${n} jogos`}.`);
  for (const r of rel.comDados) {
    const jogo = jogoDe(r);
    const linhas = [`\n🎮 ${jogo.nome}`];
    const { maiorAlta: a, maiorQueda: q, maisElo: e } = r;
    const lider = liderDoDia(r);
    if (lider) linhas.push(`👑 Líder: ${lider.l.nick}, ${lider.l.elo} ${jogo.rating}${lider.variacao === null ? "" : ` (${lider.variacao > 0 ? "+" : lider.variacao < 0 ? "−" : ""}${Math.abs(lider.variacao)} no dia)`}`);
    linhas.push(a ? `📈 Maior alta: ${a.nick}, #${a.posicaoAnterior} → #${a.posicao} (subiu ${a.variacaoPosicao})` : "📈 Ninguém subiu");
    linhas.push(q ? `📉 Maior queda: ${q.nick}, #${q.posicaoAnterior} → #${q.posicao} (caiu ${-q.variacaoPosicao})` : "📉 Ninguém caiu");
    linhas.push(e ? `⚡ Mais ${jogo.rating}: ${e.nick}, +${e.variacaoElo} (${e.elo - e.variacaoElo} → ${e.elo})` : `⚡ Ninguém ganhou ${jogo.rating}`);
    if (r.entraram.length) linhas.push(`↗️ Entraram no top ${TOP_HOJE}: ${r.entraram.map((l) => `${l.nick} (#${l.posicao})`).join(", ")}`);
    if (r.sairam.length) linhas.push(`↘️ Saíram do top ${TOP_HOJE}: ${r.sairam.map((x) => `${x.nick} (${x.agora === null ? "fora do ranking" : `#${x.agora}`})`).join(", ")}`);
    if (!r.entraram.length && !r.sairam.length) linhas.push(`Top ${TOP_HOJE} sem entradas nem saídas.`);
    const mundial = mundialDoDia(r);
    if (mundial.length) {
      const var_ = (v: number | null) => (v === null || v === 0 ? "" : ` (${v > 0 ? "+" : "−"}${Math.abs(v)} no dia)`);
      linhas.push(`🌎 No ranking mundial: ${mundial.map((f) => `${f.total} no top ${f.ate}${var_(f.variacao)}`).join(", ")}`);
    }
    partes.push(linhas.join("\n"));
  }
  if (rel.semDados.length) partes.push(`\nAinda sem 24 h de histórico para comparar: ${siglas(rel.semDados.map(jogoDe))}.`);
  const rodape = rodapeGeral(rel.comDados.map(jogoDe));
  if (rodape) partes.push(`\n${rodape}.`);
  return partes.join("\n");
}
