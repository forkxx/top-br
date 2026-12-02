// Capa do ranking do dia, da semana e do mês (períodos 24 h, 7 dias e 30 dias): cartão de abertura
// de um jogo, sem lista. Título grande com o período, as datas da janela, a carta do líder e dois
// destaques do período (quem mais subiu de posição e quem mais ganhou pontos). Quando o jogo virou
// de temporada há pouco, um selo "NOVA TEMPORADA" aparece acima da carta do líder.
// Desenhada pelo ImageResponse (Satori): só flexbox e estilos inline.

import {
  AMARELO,
  CartaVitrine,
  CLARO,
  Cabeca,
  EspacoMarcar,
  FORMATOS,
  Moldura,
  SOBE,
  STORIES_BASE,
  STORIES_TOPO,
  Triangulo,
  caber,
  cartaoSemDados,
  estiloVidro,
  paraCartao,
  rgba,
  rodapeTexto,
  type FormatoCartao,
} from "./cartoes";
import { misturar } from "./carta";
import { destaquesDoRanking } from "./destaques";
import { infoDoSnapshot, snapshotsDoJogo } from "./dados";
import { diaMes, diaMesHora } from "./formato";
import { buscarJogo, infoPeriodo } from "./jogos";
import { recursos } from "./recursos-cartao";
import type { Jogo, JogoId, LinhaRanking, Periodo } from "./tipos";

/** O selo de nova temporada fica no ar por pelo menos 7 dias (ou pela janela inteira do período, se for maior). */
const DIAS_TEMPORADA_NOVA = 7;

export interface TemporadaNova {
  temporada: string;
  inicio: Date;
}

/**
 * Temporada nova: a coleta mais recente é de uma temporada diferente de uma coleta anterior (as duas
 * com temporada informada) e a primeira coleta dessa temporada caiu dentro da janela do período (no
 * mínimo 7 dias). Some sozinho quando a temporada deixa de ser nova.
 */
export function temporadaNova(jogoId: JogoId, periodo: Periodo): TemporadaNova | null {
  const snaps = snapshotsDoJogo(jogoId);
  const atual = snaps[snaps.length - 1];
  const t = atual ? infoDoSnapshot(atual.id)?.temporada ?? null : null;
  if (!atual || !t) return null;
  let inicio: (typeof snaps)[number] | null = null;
  let virou = false;
  for (const s of snaps) {
    const ts = infoDoSnapshot(s.id)?.temporada ?? null;
    if (ts === t) inicio ??= s;
    else if (ts) {
      // Uma temporada informada diferente da atual: se vier depois do início achado, a atual recomeçou depois dela.
      inicio = null;
      virou = true;
    }
  }
  if (!virou || !inicio) return null;
  const janela = Math.max(DIAS_TEMPORADA_NOVA * 24, infoPeriodo(periodo).horas) * 3600_000;
  const comeco = new Date(inicio.coletadoEm);
  if (new Date(atual.coletadoEm).getTime() - comeco.getTime() > janela) return null;
  return { temporada: t, inicio: comeco };
}

/** "RANKING" + "DO DIA" / "DA SEMANA" / "DO MÊS". */
function rotuloPeriodo(periodo: Periodo) {
  return infoPeriodo(periodo).curto.toUpperCase();
}

/** Janela do período: "ÚLTIMAS 24 H · ATÉ 02/12" ou "25/11 A 02/12". */
function janelaTexto(jogoId: JogoId, periodo: Periodo) {
  const fim = recursos().dataColeta(jogoId);
  if (!fim) return "";
  if (periodo === "24h") return `ÚLTIMAS 24 H · ATÉ ${diaMes(fim)}`;
  const inicio = new Date(fim.getTime() - infoPeriodo(periodo).horas * 3600_000);
  return `${diaMes(inicio)} A ${diaMes(fim)}`;
}

interface DestaquePeriodo {
  rotulo: string;
  nick: string;
  valor: string;
  detalhe: string;
  /** Mostra o triângulo verde antes do valor (a fonte dos cartões não tem o caractere ▲). */
  sobe?: boolean;
}

/** Os dois destaques do período: maior alta de posição e maior ganho de pontos. Vazio sem histórico. */
function destaques(jogo: Jogo, linhas: LinhaRanking[]): DestaquePeriodo[] {
  if (!linhas.length || linhas[0].semHistorico) return [];
  const d = destaquesDoRanking(linhas);
  const lista: DestaquePeriodo[] = [];
  if (d.maiorAlta && d.maiorAlta.variacaoPosicao > 0) {
    const l = d.maiorAlta;
    const n = l.variacaoPosicao;
    lista.push({ rotulo: "MAIOR ALTA", nick: l.conta.nickNoJogo, valor: `${n} ${n === 1 ? "posição" : "posições"}`, sobe: true, detalhe: `agora #${l.atual.posicaoBR}` });
  }
  if (d.maisElo && d.maisElo.variacaoElo > 0) {
    const l = d.maisElo;
    lista.push({ rotulo: "MAIS PONTOS", nick: l.conta.nickNoJogo, valor: `+${l.variacaoElo} ${jogo.rating}`, detalhe: `${l.atual.elo} de ${jogo.rating}` });
  }
  return lista;
}

function SeloTemporada({ s, largura }: { s: number; largura?: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 12 * s,
        height: 54 * s,
        padding: `0 ${26 * s}px`,
        ...(largura ? { width: largura } : {}),
        borderRadius: 27 * s,
        background: `linear-gradient(160deg, #fff27a, ${AMARELO})`,
        boxShadow: `0 0 ${30 * s}px ${rgba(AMARELO, 0.55)}`,
        color: "#1a1400",
        fontFamily: "Barlow, CJK",
        fontSize: 34 * s,
        letterSpacing: 2 * s,
        lineHeight: 1,
      }}
    >
      <div style={{ display: "flex", width: 12 * s, height: 12 * s, borderRadius: 6 * s, background: "#1a1400" }} />
      NOVA TEMPORADA
      <div style={{ display: "flex", width: 12 * s, height: 12 * s, borderRadius: 6 * s, background: "#1a1400" }} />
    </div>
  );
}

function CaixaDestaque({ d, s, largura, jogo }: { d: DestaquePeriodo; s: number; largura: number; jogo: Jogo }) {
  const interno = largura - 2 * 22 * s;
  return (
    <div style={{ display: "flex", flexDirection: "column", ...estiloVidro(s, largura), padding: `${14 * s}px ${22 * s}px ${16 * s}px`, gap: 4 * s }}>
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: 22 * s, letterSpacing: 2 * s, color: AMARELO }}>{d.rotulo}</div>
      <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: caber(d.nick, interno, 46 * s), lineHeight: 1.05, color: "#fff", whiteSpace: "nowrap" }}>{d.nick}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 * s, fontFamily: "Barlow, CJK", lineHeight: 1 }}>
        {d.sobe ? <Triangulo tamanho={22 * s} cor={SOBE} /> : null}
        <div style={{ display: "flex", fontSize: 32 * s, color: SOBE, textShadow: `0 0 ${14 * s}px ${rgba(SOBE, 0.4)}` }}>{d.valor}</div>
        <div style={{ display: "flex", fontSize: 24 * s, color: misturar(jogo.cor, CLARO, 0.7) }}>{d.detalhe}</div>
      </div>
    </div>
  );
}

function SemComparacao({ s, largura, texto }: { s: number; largura: number; texto: string }) {
  return (
    <div style={{ display: "flex", ...estiloVidro(s, largura), padding: `${16 * s}px ${22 * s}px`, fontSize: 26 * s, lineHeight: 1.3, color: CLARO }}>
      {texto}
    </div>
  );
}

interface DisposicaoCapaPeriodo {
  s: number;
  padding: string;
  px: number;
  /** "RANKING" e o período, em px. */
  titulo: number;
  periodo: number;
  /** Largura da carta do líder (a altura é 1,52 × a largura). */
  carta: number;
  /** Título e destaques à esquerda e a carta à direita (feed e 16:9). */
  lado: boolean;
  marcar: boolean;
}

const DISPOSICAO: Record<FormatoCartao, DisposicaoCapaPeriodo> = {
  stories: { s: 1.25, padding: `${STORIES_TOPO}px 80px ${STORIES_BASE}px`, px: 80, titulo: 104, periodo: 132, carta: 330, lado: false, marcar: true },
  feed: { s: 1, padding: "56px 72px 44px", px: 72, titulo: 104, periodo: 132, carta: 340, lado: true, marcar: false },
  horizontal: { s: 1.1, padding: "72px 96px 56px", px: 96, titulo: 150, periodo: 196, carta: 470, lado: true, marcar: false },
};

/** Capa do ranking do período: título, janela de datas, carta do líder e os destaques do período. */
export function elementoCapaPeriodo({ jogoId, periodo, formato }: { jogoId: JogoId; periodo: Periodo; formato: FormatoCartao }) {
  const jogo = buscarJogo(jogoId)!;
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s } = D;
  const linhas = recursos().ranking(jogoId, periodo).map(paraCartao);
  if (linhas.length === 0) return cartaoSemDados(jogo, dim.largura, dim.altura);
  const lider = linhas[0];
  const nova = temporadaNova(jogoId, periodo);
  const lista = destaques(jogo, linhas);
  const util = dim.largura - 2 * D.px;
  const info = infoPeriodo(periodo);
  const larguraTexto = D.lado ? util - D.carta - 70 * s : util;
  const semComparar = linhas[0].semHistorico
    ? nova
      ? `Temporada ${nova.temporada} começou em ${diaMes(nova.inicio)}: as variações voltam quando houver histórico da temporada nova.`
      : `Ainda sem histórico ${info.texto.replace(/^nos /, "dos ")} para comparar.`
    : lista.length === 0
      ? `Ninguém subiu nem ganhou pontos ${info.texto}.`
      : "";

  const titulo = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: D.lado ? "flex-start" : "center" }}>
      <div
        style={{
          display: "flex",
          fontFamily: "Barlow, CJK",
          fontSize: D.titulo,
          lineHeight: 0.92,
          letterSpacing: 4 * s,
          textShadow: `0 0 ${Math.round(D.titulo * 0.45)}px ${rgba(misturar(jogo.cor, "#ffffff", 0.2), 0.75)}`,
        }}
      >
        RANKING
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "Barlow, CJK",
          fontSize: caber(rotuloPeriodo(periodo), larguraTexto, D.periodo),
          lineHeight: 0.95,
          color: AMARELO,
          textShadow: `0 0 ${Math.round(D.periodo * 0.3)}px ${rgba(AMARELO, 0.45)}`,
        }}
      >
        {rotuloPeriodo(periodo)}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 14 * s, marginTop: 14 * s, fontFamily: "Barlow, CJK", fontSize: 34 * s, color: CLARO, letterSpacing: 1 }}>
        {/* O nome do jogo já está no cabeçalho e na tarja da carta: aqui fica só a janela de datas. */}
        <div style={{ display: "flex" }}>{janelaTexto(jogoId, periodo)}</div>
      </div>
    </div>
  );

  const carta = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 * s }}>
      {nova ? <SeloTemporada s={s} /> : null}
      <CartaVitrine jogo={jogo} l={lider} w={D.carta} h={Math.round(D.carta * 1.52)} posicao={1} sombraDaPosicao />
      {D.marcar ? <EspacoMarcar altura={58} traco={4} largura={260} /> : null}
    </div>
  );

  const larguraLado = Math.min(larguraTexto, 640 * s);
  const larguraCaixa = D.lado ? larguraLado : lista.length > 1 ? (util - 24 * s) / 2 : util;
  const caixas = semComparar ? (
    <SemComparacao s={s} largura={D.lado ? larguraLado : util} texto={semComparar} />
  ) : (
    <div style={{ display: "flex", flexDirection: D.lado ? "column" : "row", gap: (D.lado ? 18 : 24) * s, justifyContent: "center" }}>
      {lista.map((d) => (
        <CaixaDestaque key={d.rotulo} d={d} s={s} largura={larguraCaixa} jogo={jogo} />
      ))}
    </div>
  );

  return (
    <Moldura jogo={jogo} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodapeTexto(jogo)}>
      <Cabeca jogo={jogo} s={s} direita={info.rotulo.toUpperCase()} />
      {D.lado ? (
        <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 70 * s }}>
          <div style={{ display: "flex", flexDirection: "column", width: larguraTexto, gap: 34 * s }}>
            {titulo}
            {caixas}
          </div>
          {carta}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between", paddingTop: 26 * s }}>
          {titulo}
          {carta}
          {caixas}
        </div>
      )}
    </Moldura>
  );
}

/** Legenda pronta da capa do período. */
export function legendaCapaPeriodo(jogoId: JogoId, periodo: Periodo): string {
  const jogo = buscarJogo(jogoId)!;
  const linhas = recursos().ranking(jogoId, periodo);
  if (!linhas.length) return `Ainda não há dados de ${jogo.nome}.`;
  const info = infoPeriodo(periodo);
  const lider = linhas[0];
  const fim = recursos().dataColeta(jogoId);
  const nova = temporadaNova(jogoId, periodo);
  const partes = [`Ranking ${info.curto} de ${jogo.nome}: ${lider.conta.nickNoJogo} lidera o Brasil com ${lider.atual.elo} de ${jogo.rating}.`];
  if (nova) partes.push(`Nova temporada: a temporada ${nova.temporada} começou em ${diaMes(nova.inicio)}.`);
  for (const d of destaques(jogo, linhas)) {
    partes.push(d.rotulo === "MAIOR ALTA" ? `Maior alta ${info.naJanela}: ${d.nick}, ${d.valor} (${d.detalhe}).` : `Mais pontos ${info.naJanela}: ${d.nick}, ${d.valor}.`);
  }
  partes.push(`Dados: ${recursos().fonte(jogoId) ?? jogo.fonte}${fim ? ` · ${diaMesHora(fim)}` : ""}.`);
  return partes.join("\n");
}
