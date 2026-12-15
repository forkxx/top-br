// Cartão geral "Relatório do dia" (ou "da semana" / "do mês", conforme o período escolhido no estúdio):
// o mais importante da janela em todos os jogos num cartão
// só, no fundo do cartão "Brasil no mundial". Cada jogo é uma linha zebrada com a barra da cor do
// jogo à esquerda: selo e líder, e três caixas (mais ELO/MMR, menos ELO/MMR e mais vitórias) com foto,
// nick e de → para. Os rótulos das caixas aparecem uma vez só no topo. Embaixo, as pílulas de quem
// entrou e saiu do top 15 e os brasileiros no top 100/500 mundial.
//
// Usa exatamente os números do painel "Hoje" do site (resumoHoje). Jogo sem coleta de 24 h atrás
// para comparar aparece com um aviso, sem números. Desenhado pelo ImageResponse (Satori): só
// flexbox e estilos inline.

import type { ReactNode } from "react";
import { AMARELO, AvatarCartao, BandeiraBR, CAI, CLARO, Cabeca, IconeFaccaoCartao, LogoMarca, Moldura, SOBE, STORIES_BASE, STORIES_TOPO, Triangulo, nickDoCartao, rgba } from "./cartoes";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { SeloJogo, estiloPainel } from "./cartao-mundial";
import { GERAL, periodoReal, rodapeGeral, siglas } from "./cartoes-variacao";
import { faccaoVisivel } from "./faccoes";
import { recursos } from "./recursos-cartao";
import { dataHora, diaMesHora } from "./formato";
import { TOP_HOJE, resumoHoje, type ResumoHoje } from "./hoje";
import { infoDoSnapshot } from "./dados";
import { JOGOS, buscarJogo, infoPeriodo } from "./jogos";
import { rankingVisivel, snapshotAtual, snapshotInicioPeriodo } from "./ranking";
import type { Jogo, LinhaVisivel, Periodo } from "./tipos";

/* ------------------------------------------------------------------ */
/* Dados                                                               */
/* ------------------------------------------------------------------ */

export interface Relatorio {
  /** Janela do relatório: 24 h (do dia), 7 dias (da semana) ou 30 dias (do mês). */
  periodo: Periodo;
  /** Jogos com comparação de 24 h, do mais agitado para o menos agitado (a mesma ordem do painel Hoje). */
  comDados: ResumoHoje[];
  /** Jogos ainda sem 24 h de coletas para comparar. */
  semDados: ResumoHoje[];
  /** Soma das posições trocadas em todos os jogos com dados. */
  totalGiro: number;
  /** Coleta mais recente entre os jogos com dados. */
  ate: Date | null;
}

/** Título do cabeçalho conforme o período escolhido no estúdio. */
export const TITULO_RELATORIO: Record<Periodo, string> = { "24h": "RELATÓRIO DO DIA", "48h": "RELATÓRIO DE 48 HORAS", "7d": "RELATÓRIO DA SEMANA", "30d": "RELATÓRIO DO MÊS" };

/** "24 h de coletas" no dia, "48 h" em 48 h; na semana e no mês basta uma janela parcial de 12 h (ver janelaDoPeriodo). */
const minimoHistorico = (periodo: Periodo) => (periodo === "24h" ? "24 h" : periodo === "48h" ? "48 h" : "12 h");

export function relatorioDoDia(periodo: Periodo = "24h"): Relatorio {
  const todos = JOGOS.map((j) => resumoHoje(j.id, periodo));
  const comDados = todos.filter((r) => r.temDados).sort((a, b) => b.agitacao - a.agitacao || b.giro - a.giro);
  const semDados = todos.filter((r) => !r.temDados);
  const datas = comDados.map((r) => (r.ate ? new Date(r.ate).getTime() : 0)).filter(Boolean);
  return {
    periodo,
    comDados,
    semDados,
    totalGiro: comDados.reduce((s, r) => s + r.giro, 0),
    ate: datas.length ? new Date(Math.max(...datas)) : null,
  };
}

const jogoDe = (r: ResumoHoje) => buscarJogo(r.jogoId)!;

/** O #1 BR do jogo agora, com o ELO/MMR ganho ou perdido no período do resumo (null se ele não tem histórico). */
export function liderDoDia(r: ResumoHoje): { l: LinhaVisivel; variacao: number | null } | null {
  const l = rankingVisivel(r.jogoId, r.periodo)[0];
  if (!l) return null;
  return { l, variacao: l.novo || l.semHistorico ? null : l.variacaoElo };
}

/** Faixas mundiais do relatório. */
export const FAIXAS_RELATORIO = [100, 500] as const;

export interface FaixaMundialDia {
  ate: number;
  total: number;
  /** Quantos brasileiros a mais (ou a menos) que na coleta do início do período; null sem comparação (outra temporada ou sem posição antes). */
  variacao: number | null;
}

/** Brasileiros no top 100 e top 500 mundial agora e a variação desde a coleta do início do período. Vazio se a fonte não informa a posição mundial. */
export function mundialDoDia(r: ResumoHoje): FaixaMundialDia[] {
  const atual = snapshotAtual(r.jogoId);
  const posicoes = (entradas: { posicaoMundial?: number | null }[]) => entradas.map((e) => e.posicaoMundial).filter((n): n is number => typeof n === "number" && n > 0);
  const agora = atual ? posicoes(atual.entradas) : [];
  if (!agora.length) return [];
  const inicio = r.temDados ? snapshotInicioPeriodo(r.jogoId, r.periodo) : undefined;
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
  /** "#81 → #75" embaixo do nick. */
  dePara: boolean;
  /** Mostra "Top 15 sem entradas nem saídas" quando nada mudou (no feed some, para caber). */
  avisoSemMudanca: boolean;
  /** Pílulas do mundial mais compactas (letra menor), para "TOP 100 MUNDIAL" caber na linha do top 15. */
  mundialCurto: boolean;
  /** Mundial na mesma linha das pílulas do top 15; no stories, que tem altura de sobra, ele vai numa linha própria. */
  mundialNaLinha: boolean;
  /** Quantas pílulas cabem em cada lado (entraram / saíram) antes do "+N". */
  maxPilulas: number;
}

const DISPOSICAO: Record<FormatoCartao, Disposicao> = {
  stories: { s: 1.0, p: 0.98, padding: `${STORIES_TOPO}px 60px ${STORIES_BASE}px`, titulo: 104, vao: 10, dePara: true, mundialCurto: false, mundialNaLinha: false, maxPilulas: 2, avisoSemMudanca: true },
  feed: { s: 1, p: 0.84, padding: "42px 52px 28px", titulo: 60, vao: 6, dePara: false, mundialCurto: true, mundialNaLinha: true, maxPilulas: 2, avisoSemMudanca: false },
  horizontal: { s: 1.1, p: 0.8, padding: "44px 72px 30px", titulo: 76, vao: 6, dePara: true, mundialCurto: false, mundialNaLinha: true, maxPilulas: 3, avisoSemMudanca: true },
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
    <div style={{ display: "block", fontFamily: "Inter, CJK", fontWeight: peso, fontSize: tamanho, color: cor, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "100%" }}>
      {children}
    </div>
  );
}

type TipoCelula = "elo" | "menos" | "vitorias";

const ROTULO: Record<TipoCelula, string> = { elo: "MAIS ELO/MMR", menos: "MENOS ELO/MMR", vitorias: "MAIS VITÓRIAS" };
/** Ordem das células: o maior ganho de ELO/MMR, a maior perda de ELO/MMR e quem mais venceu no período. */
const ORDEM_CELULAS: TipoCelula[] = ["elo", "menos", "vitorias"];
const corDe = (tipo: TipoCelula) => (tipo === "menos" ? CAI : SOBE);

/** A fonte do jogo informa vitórias e derrotas? (A CBSC2, do SC2, manda sempre 0.) */
const fonteTemVitorias = (r: ResumoHoje) => (snapshotAtual(r.jogoId)?.entradas ?? []).some((e) => e.vitorias > 0 || e.derrotas > 0);

/** "1 vitória" / "34 vitórias". */
const vitorias = (n: number) => (n === 1 ? "1 vitória" : `${n} vitórias`);

/** Uma das três células do jogo, numa caixa na cor do destaque: número grande, foto, nick embaixo e de → para. */
function Celula({ tipo, r, jogo, D }: { tipo: TipoCelula; r: ResumoHoje; jogo: Jogo; D: Disposicao }) {
  const { p } = D;
  const v = r.maisVitorias;
  const l = tipo === "menos" ? r.menosElo : tipo === "vitorias" ? v?.l ?? null : r.maisElo;
  const cor = corDe(tipo);
  const vazio = tipo === "menos" ? `Ninguém perdeu ${jogo.rating}` : tipo === "vitorias" ? (fonteTemVitorias(r) ? "Ninguém venceu" : "Fonte sem vitórias") : `Ninguém ganhou ${jogo.rating}`;
  const valor = !l ? "" : tipo === "elo" ? `+${l.variacaoElo}` : tipo === "menos" ? `−${Math.abs(l.variacaoElo)}` : String(v!.vitorias);
  // Mais vitórias: "34 vitórias em 60 partidas" no lugar do ELO de antes → depois.
  const dePara = !l ? "" : tipo === "vitorias" ? `${vitorias(v!.vitorias)} em ${v!.vitorias + v!.derrotas} jogos` : `${l.elo - l.variacaoElo} → ${l.elo}`;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: 0,
        minWidth: 0,
        gap: 4 * p,
        padding: `${8 * p}px ${11 * p}px`,
        borderRadius: 12 * p,
        border: `${1.5 * p}px solid ${rgba(cor, 0.35)}`,
        background: rgba(cor, 0.07),
      }}
    >
      {l ? (
        <div style={{ display: "flex", alignItems: "center", gap: 10 * p }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4 * p, color: cor, flexShrink: 0 }}>
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 46 * p, lineHeight: 1, textShadow: `0 0 ${14 * p}px ${rgba(cor, 0.55)}` }}>{valor}</div>
          </div>
          <Avatar l={l} tamanho={40 * p} />
        </div>
      ) : null}
      {l ? <Corta tamanho={22 * p}>{nickDoCartao(l.nick)}</Corta> : null}
      {l && D.dePara ? <Corta tamanho={17 * p} cor={CLARO} peso={500}>{dePara}</Corta> : null}
      {l ? null : <div style={{ display: "flex", fontSize: 19 * p, color: rgba("#ffffff", 0.55), height: 46 * p, alignItems: "center" }}>{vazio}</div>}
    </div>
  );
}

/** Vão entre as células, com uma linha fina no meio. */
const VAO_CELULAS = 12;
function Divisor({ p }: { p: number }) {
  return <div style={{ display: "flex", width: 1.5 * p, alignSelf: "stretch", background: "rgba(255,255,255,0.18)", flexShrink: 0 }} />;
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
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 19 * p, color: cor, flexShrink: 0 }}>{posicao}</div>
    </div>
  );
}

/** "+2": as pílulas que não couberam. */
function Mais({ n, p, cor }: { n: number; p: number; cor: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: 34 * p, padding: `0 ${11 * p}px`, borderRadius: 999, border: `${1.5 * p}px solid ${rgba(cor, 0.5)}`, fontFamily: "Barlow, CJK", fontSize: 19 * p, color: cor, flexShrink: 0 }}>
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
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: tamanho, lineHeight: 1 }}>{v === 0 ? "=" : String(Math.abs(v))}</div>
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
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 19 * p, letterSpacing: 1.5 * p, color: AMARELO }}>LÍDER</div>
            <BandeiraBR largura={Math.round(22 * p)} raio={2 * p} />
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 * p, maxWidth: largura, minWidth: 0 }}>
            <Avatar l={lider.l} tamanho={28 * p} />
            <Corta tamanho={16 * p}>{nickDoCartao(lider.l.nick)}</Corta>
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 5 * p }}>
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 28 * p, lineHeight: 1, color: "#fff" }}>{String(lider.l.elo)}</div>
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 15 * p, letterSpacing: 1, color: CLARO }}>{jogo.rating}</div>
          </div>
          {lider.variacao ? <SetaVariacao v={lider.variacao} p={p} tamanho={22 * p} /> : null}
        </div>
      ) : null}
    </div>
  );
}

/** Brasileiros no top 100 e no top 500 mundial, com a seta da variação no dia. */
function MundialDia({ r, p, curto }: { r: ResumoHoje; p: number; curto: boolean }) {
  const faixas = mundialDoDia(r);
  if (!faixas.length) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 * p, flexShrink: 0 }}>
      {faixas.map((f) => (
        <div
          key={f.ate}
          style={{
            display: "flex",
            alignItems: "center",
            gap: (curto ? 6 : 9) * p,
            height: 36 * p,
            padding: `0 ${(curto ? 10 : 14) * p}px`,
            borderRadius: 999,
            border: `${1.5 * p}px solid rgba(255,255,255,0.22)`,
            background: "rgba(255,255,255,0.07)",
          }}
        >
          {/* Sempre "MUNDIAL": só "TOP 100" se lia como top 100 do Brasil. No feed, letra menor para caber. */}
          <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: (curto ? 15 : 19) * p, letterSpacing: (curto ? 0.6 : 1.5) * p, color: CLARO }}>{`TOP ${f.ate} MUNDIAL`}</div>
          <BandeiraBR largura={Math.round(26 * p)} raio={3 * p} />
          <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 26 * p, lineHeight: 1, color: "#fff" }}>{String(f.total)}</div>
          <SetaVariacao v={f.variacao} p={p} tamanho={19 * p} />
        </div>
      ))}
    </div>
  );
}

/** Linha embaixo das células: rótulo TOP 15, pílulas de quem entrou e saiu, e o mundial à direita. */
function LinhaTop15({ r, D, largura, semMundial = false }: { r: ResumoHoje; D: Disposicao; largura: number; semMundial?: boolean }) {
  const { p } = D;
  const temPilulas = r.entraram.length > 0 || r.sairam.length > 0;
  const mundial = mundialDoDia(r);
  if (!temPilulas && !mundial.length && !D.avisoSemMudanca) return null;
  const rotulo = temPilulas ? 66 * p : 0;
  if (!D.mundialNaLinha) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 * p, width: largura }}>
        {temPilulas || D.avisoSemMudanca ? <LinhaTop15 r={r} D={{ ...D, mundialNaLinha: true }} largura={largura} semMundial /> : null}
        <MundialDia r={r} p={p} curto={D.mundialCurto} />
      </div>
    );
  }
  const larguraMundial = mundial.length && !semMundial ? mundial.length * (D.mundialCurto ? 206 : 262) * p + (mundial.length - 1) * 8 * p : 0;
  const larguraPilulas = largura - rotulo - (larguraMundial ? larguraMundial + 12 * p : 0);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 * p, width: largura }}>
      {rotulo ? <div style={{ display: "flex", width: rotulo - 12 * p, flexShrink: 0, fontFamily: "Barlow, CJK", fontSize: 18 * p, letterSpacing: 1.2 * p, color: CLARO }}>{`TOP ${TOP_HOJE}`}</div> : null}
      {temPilulas || !mundial.length || semMundial ? (
        <div style={{ display: "flex", width: larguraPilulas, minWidth: 0 }}>
          <Pilulas r={r} D={larguraMundial && D.mundialCurto ? { ...D, maxPilulas: Math.min(D.maxPilulas, 1) } : D} emColuna={false} largura={larguraPilulas} />
        </div>
      ) : null}
      {semMundial ? null : <MundialDia r={r} p={p} curto={D.mundialCurto} />}
    </div>
  );
}

/** Medidas horizontais do painel, usadas também para alinhar os rótulos do topo com as células. */
function medidasPainel(p: number, largura: number) {
  const barra = 8 * p;
  const pad = 22 * p;
  const lateral = 128 * p;
  const vao = 18 * p;
  const esquerdaCelulas = barra + pad + lateral + vao + 2 * p + vao;
  return { barra, pad, lateral, vao, esquerdaCelulas, larguraCelulas: largura - esquerdaCelulas - pad };
}

/** Painel de um jogo com dados: uma linha zebrada com a barra da cor do jogo à esquerda. */
function PainelJogo({ r, D, largura, indice }: { r: ResumoHoje; D: Disposicao; largura: number; indice: number }) {
  const { p } = D;
  const jogo = jogoDe(r);
  const { barra, pad, lateral, vao, larguraCelulas } = medidasPainel(p, largura);
  const celulas: ReactNode[] = [];
  ORDEM_CELULAS.forEach((t, k) => {
    if (k) celulas.push(<Divisor key={`d${k}`} p={p} />);
    celulas.push(<Celula key={t} tipo={t} r={r} jogo={jogo} D={D} />);
  });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        width: largura,
        padding: `${12 * p}px ${pad}px`,
        gap: vao,
        borderRadius: 10 * p,
        borderLeft: `${barra}px solid ${jogo.cor}`,
        background: indice % 2 ? "rgba(255,255,255,0.035)" : "rgba(255,255,255,0.09)",
      }}
    >
      <LateralJogo r={r} jogo={jogo} p={p} largura={lateral} />
      <div style={{ display: "flex", width: 2 * p, alignSelf: "stretch", margin: `${4 * p}px 0`, borderRadius: 2, background: "rgba(255,255,255,0.16)", flexShrink: 0 }} />
      <div style={{ display: "flex", flexDirection: "column", width: larguraCelulas, gap: 10 * p }}>
        <div style={{ display: "flex", gap: VAO_CELULAS * p, width: larguraCelulas }}>{celulas}</div>
        <LinhaTop15 r={r} D={D} largura={larguraCelulas} />
      </div>
    </div>
  );
}

/** Rótulos das três colunas, uma vez só acima das linhas dos jogos, alinhados com as células. */
function RotulosTopo({ D, largura }: { D: Disposicao; largura: number }) {
  const { p } = D;
  const { esquerdaCelulas, larguraCelulas } = medidasPainel(p, largura);
  return (
    <div style={{ display: "flex", width: largura, marginBottom: 2 * p }}>
      <div style={{ display: "flex", width: esquerdaCelulas, flexShrink: 0 }} />
      <div style={{ display: "flex", gap: (2 * VAO_CELULAS + 1.5) * p, width: larguraCelulas }}>
        {ORDEM_CELULAS.map((t) => (
          <div key={t} style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0, gap: 4 * p }}>
            <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 20 * p, letterSpacing: 1.5 * p, color: CLARO }}>{ROTULO[t]}</div>
            <div style={{ display: "flex", width: "38%", height: 4 * p, borderRadius: 9, background: corDe(t), boxShadow: `0 0 ${8 * p}px ${corDe(t)}` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

/** "Temporada 15 começou em 01/12 às 17:30" (null se o jogo não está numa temporada nova). */
export function textoTemporadaNova(r: ResumoHoje): string | null {
  const t = r.temporadaNova;
  return t ? `Temporada ${t.temporada} começou em ${diaMesHora(new Date(t.inicio))}` : null;
}

/** "24 brasileiros já ranqueados" / "1 brasileiro já ranqueado". */
const ranqueados = (n: number) => (n === 1 ? "1 brasileiro já ranqueado" : `${n} brasileiros já ranqueados`);

/**
 * Painel de um jogo que acabou de virar a temporada: o líder BR de agora e o selo "TEMPORADA NOVA",
 * sem as comparações (o ranking zerou e não há 24 h da temporada nova para comparar).
 */
function PainelTemporadaNova({ r, D, largura, indice }: { r: ResumoHoje; D: Disposicao; largura: number; indice: number }) {
  const { p } = D;
  const jogo = jogoDe(r);
  const t = r.temporadaNova!;
  const { barra, pad, lateral, vao, larguraCelulas } = medidasPainel(p, largura);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        width: largura,
        padding: `${12 * p}px ${pad}px`,
        gap: vao,
        borderRadius: 10 * p,
        borderLeft: `${barra}px solid ${jogo.cor}`,
        background: indice % 2 ? "rgba(255,255,255,0.035)" : "rgba(255,255,255,0.09)",
      }}
    >
      <LateralJogo r={r} jogo={jogo} p={p} largura={lateral} />
      <div style={{ display: "flex", width: 2 * p, alignSelf: "stretch", margin: `${4 * p}px 0`, borderRadius: 2, background: "rgba(255,255,255,0.16)", flexShrink: 0 }} />
      <div style={{ display: "flex", flexDirection: "column", width: larguraCelulas, gap: 10 * p, alignSelf: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 * p, minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              height: 38 * p,
              padding: `0 ${16 * p}px`,
              borderRadius: 999,
              border: `${1.5 * p}px solid ${rgba(AMARELO, 0.8)}`,
              background: rgba(AMARELO, 0.14),
              boxShadow: `0 0 ${14 * p}px ${rgba(AMARELO, 0.35)}`,
              fontFamily: "Barlow, CJK",
              fontSize: 22 * p,
              letterSpacing: 1.5 * p,
              color: AMARELO,
              flexShrink: 0,
            }}
          >
            TEMPORADA NOVA
          </div>
          <Corta tamanho={22 * p}>{textoTemporadaNova(r)}</Corta>
        </div>
        <Corta tamanho={18 * p} cor={CLARO} peso={500}>{`Ranking zerado · ${ranqueados(t.jogadores)} · as comparações voltam com ${minimoHistorico(r.periodo)} de coletas`}</Corta>
        <MundialDia r={r} p={p} curto={D.mundialCurto} />
      </div>
    </div>
  );
}

/** Painel compacto de um jogo sem histórico para comparar no período: só o aviso. */
function PainelSemDados({ r, D }: { r: ResumoHoje; D: Disposicao }) {
  const { p } = D;
  const jogo = jogoDe(r);
  const texto = r.primeiraColeta
    ? `Ainda sem ${minimoHistorico(r.periodo)} de coletas para comparar (primeira coleta em ${dataHora(new Date(r.primeiraColeta))})`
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

export function elementoRelatorio(formato: FormatoCartao, periodo: Periodo = "24h") {
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const rel = relatorioDoDia(periodo);
  // Selo à direita: "24 H", "7 DIAS", "30 DIAS" ou, com histórico ainda curto, "DESDE 01/12" (a janela de verdade).
  const real = periodoReal(rel.comDados.map(jogoDe), periodo);
  // No stories, que já vai até o limite, a linha "Histórico: ..." (janelas diferentes por jogo) cabe com os painéis um pouco menores.
  const D = formato === "stories" && real.nota ? { ...DISPOSICAO[formato], p: 0.93 } : DISPOSICAO[formato];
  const { s } = D;
  const px = parseInt(D.padding.split(" ")[1], 10);
  const util = dim.largura - 2 * px;
  const cabecalho = <Cabeca jogo={GERAL} s={s} rotulo={TITULO_RELATORIO[periodo]} soRotulo direita={real.direita} icone={<LogoMarca tamanho={58 * s} />} />;
  const corpo: ReactNode = rel.comDados.length ? (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: D.vao }}>
      <RotulosTopo D={D} largura={util} />
      {rel.comDados.map((r, i) => (
        <PainelJogo key={r.jogoId} r={r} D={D} largura={util} indice={i} />
      ))}
      {rel.semDados.filter((r) => r.temporadaNova).map((r, i) => (
        <PainelTemporadaNova key={r.jogoId} r={r} D={D} largura={util} indice={rel.comDados.length + i} />
      ))}
      {rel.semDados.filter((r) => !r.temporadaNova).map((r) => (
        <PainelSemDados key={r.jogoId} r={r} D={D} />
      ))}
      {/* Jogos com janelas parciais diferentes: diz o histórico de cada um em vez de fingir 7 ou 30 dias. */}
      {real.nota ? <div style={{ display: "flex", flexShrink: 0, minWidth: 0 }}><Corta tamanho={17 * D.p} cor={CLARO} peso={500}>{real.nota}</Corta></div> : null}
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", gap: 18 * s }}>
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 64 * s, lineHeight: 1.05 }}>{`Ainda sem ${minimoHistorico(periodo)} de histórico`}</div>
      <div style={{ display: "flex", fontSize: 30 * s, color: CLARO, lineHeight: 1.35 }}>{`O relatório aparece quando os jogos tiverem ${minimoHistorico(periodo)} de coletas para comparar.`}</div>
    </div>
  );

  return (
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodapeGeral([...rel.comDados, ...rel.semDados.filter((r) => r.temporadaNova)].map(jogoDe), true)}>
      {cabecalho}
      <div style={{ display: "flex", height: (formato === "stories" ? 40 : 22) * s }} />
      {corpo}
    </Moldura>
  );
}

/* ------------------------------------------------------------------ */
/* Legenda                                                             */
/* ------------------------------------------------------------------ */

export function legendaRelatorio(periodo: Periodo = "24h"): string {
  const rel = relatorioDoDia(periodo);
  const info = infoPeriodo(periodo);
  const nome = `Relatório ${info.curto}`;
  if (!rel.comDados.length) return `Os rankings do Top BR ainda não têm ${minimoHistorico(periodo)} de coletas para comparar. O ${nome.toLowerCase()} aparece em breve.`;
  const n = rel.comDados.length;
  const real = periodoReal(rel.comDados.map(jogoDe), periodo);
  const partes = [`📋 ${nome} do Top BR: o que mudou nos rankings brasileiros ${real.texto}${rel.ate ? ` (até ${dataHora(rel.ate)})` : ""}.`];
  partes.push(`🔁 ${rel.totalGiro} posições trocadas ${n === 1 ? `em ${jogoDe(rel.comDados[0]).nome}` : `nos ${n} jogos`}.`);
  for (const r of rel.comDados) {
    const jogo = jogoDe(r);
    const linhas = [`\n🎮 ${jogo.nome}`];
    const { menosElo: m, maisVitorias: v, maisElo: e } = r;
    const lider = liderDoDia(r);
    if (lider) linhas.push(`👑 Líder: ${lider.l.nick}, ${lider.l.elo} ${jogo.rating}${lider.variacao === null ? "" : ` (${lider.variacao > 0 ? "+" : lider.variacao < 0 ? "−" : ""}${Math.abs(lider.variacao)} ${info.naJanela})`}`);
    linhas.push(e ? `⚡ Mais ${jogo.rating}: ${e.nick}, +${e.variacaoElo} (${e.elo - e.variacaoElo} → ${e.elo})` : `⚡ Ninguém ganhou ${jogo.rating}`);
    linhas.push(m ? `🔻 Menos ${jogo.rating}: ${m.nick}, −${Math.abs(m.variacaoElo)} (${m.elo - m.variacaoElo} → ${m.elo})` : `🔻 Ninguém perdeu ${jogo.rating}`);
    linhas.push(v ? `🏆 Mais vitórias: ${v.l.nick}, ${vitorias(v.vitorias)} em ${v.vitorias + v.derrotas} partidas` : (fonteTemVitorias(r) ? "🏆 Ninguém venceu" : "🏆 A fonte não informa vitórias"));
    if (r.entraram.length) linhas.push(`↗️ Entraram no top ${TOP_HOJE}: ${r.entraram.map((l) => `${l.nick} (#${l.posicao})`).join(", ")}`);
    if (r.sairam.length) linhas.push(`↘️ Saíram do top ${TOP_HOJE}: ${r.sairam.map((x) => `${x.nick} (${x.agora === null ? "fora do ranking" : `#${x.agora}`})`).join(", ")}`);
    if (!r.entraram.length && !r.sairam.length) linhas.push(`Top ${TOP_HOJE} sem entradas nem saídas.`);
    const mundial = mundialDoDia(r);
    if (mundial.length) {
      const var_ = (v: number | null) => (v === null || v === 0 ? "" : ` (${v > 0 ? "+" : "−"}${Math.abs(v)} ${info.naJanela})`);
      linhas.push(`🌎 No ranking mundial: ${mundial.map((f) => `${f.total} no top ${f.ate}${var_(f.variacao)}`).join(", ")}`);
    }
    partes.push(linhas.join("\n"));
  }
  for (const r of rel.semDados.filter((x) => x.temporadaNova)) {
    const jogo = jogoDe(r);
    const linhas = [`\n🎮 ${jogo.nome}`, `🆕 ${textoTemporadaNova(r)}: ranking zerado, ${ranqueados(r.temporadaNova!.jogadores)}.`];
    const lider = liderDoDia(r);
    if (lider) linhas.push(`👑 Líder: ${lider.l.nick}, ${lider.l.elo} ${jogo.rating}`);
    partes.push(linhas.join("\n"));
  }
  const semHistorico = rel.semDados.filter((r) => !r.temporadaNova);
  if (semHistorico.length) partes.push(`\nAinda sem ${minimoHistorico(periodo)} de histórico para comparar: ${siglas(semHistorico.map(jogoDe))}.`);
  const rodape = rodapeGeral(rel.comDados.map(jogoDe));
  if (rodape) partes.push(`\n${rodape}.`);
  return partes.join("\n");
}
