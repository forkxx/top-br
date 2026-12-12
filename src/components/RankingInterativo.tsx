"use client";

import Link from "@/components/LinkIntencao";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import type { Jogo, LinhaVisivel, Periodo } from "@/lib/tipos";
import { racaAvatar } from "@/lib/faccoes";
import { Avatar } from "./Avatar";
import { Destaques } from "./Destaques";
import { Podio } from "./Podio";
import { IconeFaccao, IconeRaca } from "./SeloFaccao";
import { Sparkline } from "./Sparkline";
import { VariacaoElo, VariacaoPosicao } from "./Variacao";

export interface PeriodoInfo {
  id: Periodo;
  rotulo: string;
  texto: string;
  naJanela: string;
  /** Caminho da página deste período, sem o basePath. */
  href: string;
  /** Ainda não há coleta antiga o bastante para comparar neste período. */
  semHistorico?: boolean;
  /** Semana ou mês com histórico ainda curto: "desde 28/11 (4 dias de histórico; ...)". */
  textoReal?: string;
  /** "desde 28/11 · 4 dias" (dica do chip). */
  rotuloReal?: string;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Rótulo do filtro para quem a fonte não informa raça, civilização ou deus. */
const SEM_INFO = "Sem informação";

/**
 * Linha do filtro de raça; `principal` marca quem entra pela raça secundária (e qual é a principal).
 * Nessas linhas, `variacaoElo` e `serie` são do MMR da raça secundária; `semVarRaca` diz que a coleta
 * do início do período não tinha o MMR dela (a raça ainda não tinha 5 partidas, por exemplo).
 */
type LinhaFiltro = LinhaVisivel & { principal?: string; semVarRaca?: boolean };

/**
 * Quem aparece no filtro de uma facção: quem tem ela como principal e, no WC3, quem também joga
 * com ela (com o MMR dessa raça), tudo em ordem de MMR.
 */
function linhasDaFaccao(linhas: LinhaVisivel[], faccao: string): LinhaFiltro[] {
  const lista: LinhaFiltro[] = [];
  for (const l of linhas) {
    if (l.faccao === faccao) lista.push(l);
    const outra = faccao ? l.outras?.find((o) => o.faccao === faccao) : undefined;
    if (outra)
      lista.push({
        ...l,
        faccao,
        corFaccao: outra.cor,
        elo: outra.elo,
        variacaoElo: outra.variacaoElo ?? 0,
        serie: outra.serie,
        principal: l.faccao,
        semVarRaca: outra.variacaoElo === null,
      });
  }
  return lista.sort((a, b) => b.elo - a.elo || a.posicao - b.posicao);
}

/** Opções do filtro: as facções presentes no top, da mais jogada para a menos, e "Sem informação" no fim. */
function opcoesFaccao(linhas: LinhaVisivel[]) {
  const contagem = new Map<string, { n: number; cor: string }>();
  const contar = (id: string, cor: string) => contagem.set(id, { n: (contagem.get(id)?.n ?? 0) + 1, cor });
  for (const l of linhas) {
    contar(l.faccao, l.corFaccao);
    for (const o of l.outras ?? []) contar(o.faccao, o.cor);
  }
  return [...contagem.entries()]
    .map(([id, { n, cor }]) => ({ id, n, cor }))
    .sort((a, b) => (a.id === "" ? 1 : b.id === "" ? -1 : b.n - a.n || a.id.localeCompare(b.id, "pt-BR")));
}

/** Filtro de raça só nos jogos em que a raça importa no ranking (WC3 e SC2). */
const JOGOS_COM_FILTRO_RACA = new Set(["wc3", "sc2"]);

/** Quantos jogadores mudaram de posição (ou estrearam) no período: o contador do chip. */
function mudancasNoPeriodo(linhas: LinhaVisivel[]) {
  return linhas.filter((l) => !l.semHistorico && (l.novo || l.variacaoPosicao !== 0)).length;
}

const semInscricao = () => () => {};

/** Nick sem acento e em minúsculas, para a busca da tabela. */
const normalizar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Linhas da tabela na abertura da página; o resto do top 100 entra no "Mostrar mais" (página leve no celular), e depois dele o 101–200, baixado à parte. */
const LINHAS_INICIAIS = 50;
/**
 * Linhas que vêm prontas no HTML. As outras até LINHAS_INICIAIS entram logo depois, quando o
 * navegador fica livre: no celular, a página abria com 1.140 elementos e o LCP esperava ~3,5 s de
 * processamento; assim o primeiro desenho e a hidratação têm menos da metade da tabela.
 */
const LINHAS_NO_HTML = 20;

function lerFiltroDaUrl(): string | null {
  const v = new URLSearchParams(window.location.search).get("faccao");
  if (v === null) return null;
  return v === SEM_INFO ? "" : v;
}

/**
 * Ranking com troca de período sem recarregar. Ao trocar, cada linha sai da
 * posição que tinha no início do período e desliza até a posição atual.
 */
export function RankingInterativo({
  jogo,
  dados,
  maisElo,
  periodos,
  periodoInicial,
  totalAmpliado = 0,
}: {
  jogo: Jogo;
  dados: Record<Periodo, LinhaVisivel[]>;
  /** Quem mais ganhou ELO/MMR em cada período entre todos os BRs (o ranking em `dados` vai até o 100). */
  maisElo?: Record<Periodo, LinhaVisivel | null>;
  periodos: PeriodoInfo[];
  periodoInicial: Periodo;
  /** Até que posição vai o ranking expandido (top 200, ou menos se a fonte tiver menos brasileiros). */
  totalAmpliado?: number;
}) {
  const [periodo, setPeriodo] = useState<Periodo>(periodoInicial);
  // null = todas as facções; "" = jogadores sem a informação na fonte.
  // Antes de qualquer clique vale o filtro do endereço (?faccao=Orc), lido só no navegador
  // para o HTML estático bater com a primeira renderização.
  const daUrl = useSyncExternalStore(semInscricao, lerFiltroDaUrl, () => null);
  const [escolhida, setFaccao] = useState<string | null | undefined>(undefined);
  const faccao = escolhida === undefined ? daUrl : escolhida;
  const animar = useRef(false);
  // A entrada em cascata vale só para a abertura da página; depois de trocar o período,
  // as linhas deslizam pela animação própria da troca.
  const [cascata, setCascata] = useState(true);
  const [tudo, setTudo] = useState(false);
  // Do 101 ao 200: baixado só quando alguém pede (a página abre leve, com o top 100).
  const [extra, setExtra] = useState<Record<Periodo, LinhaVisivel[]> | null>(null);
  const [baixando, setBaixando] = useState<"" | "sim" | "erro">("");
  const verTop200 = async () => {
    setBaixando("sim");
    try {
      const r = await fetch(`${BASE}/ranking-extra/${jogo.id}.json`);
      if (!r.ok) throw new Error(String(r.status));
      setExtra(await r.json());
      setTudo(true);
      setBaixando("");
    } catch {
      setBaixando("erro");
    }
  };
  // Busca na tabela: filtra enquanto digita, inclusive nas linhas que ficam no "Mostrar mais".
  const [q, setQ] = useState("");
  const termo = normalizar(q);
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setPronto(true), { timeout: 1500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setPronto(true), 200);
    return () => window.clearTimeout(id);
  }, []);
  const corpo = useRef<HTMLTableSectionElement>(null);
  const podio = useRef<HTMLDivElement>(null);
  const linhas = useMemo(() => (extra ? [...dados[periodo], ...(extra[periodo] ?? [])] : dados[periodo]), [dados, extra, periodo]);
  const info = periodos.find((p) => p.id === periodo)!;
  // Período sem histórico: as colunas de variação só teriam traços, então saem da tabela.
  const comVar = !info.semHistorico;
  const opcoes = useMemo(() => opcoesFaccao(extra ? [...dados[periodoInicial], ...(extra[periodoInicial] ?? [])] : dados[periodoInicial]), [dados, extra, periodoInicial]);
  const filtrando = faccao !== null && opcoes.some((o) => o.id === faccao);

  // No celular a lista de facções rola de lado: traz a opção escolhida para a vista.
  const filtroEl = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const caixa = filtroEl.current;
    const botao = caixa?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!caixa || !botao) return;
    const esq = botao.getBoundingClientRect().left - caixa.getBoundingClientRect().left + caixa.scrollLeft;
    if (esq < caixa.scrollLeft || esq + botao.offsetWidth > caixa.scrollLeft + caixa.clientWidth) caixa.scrollLeft = esq - 12;
  }, [faccao]);

  const busca = (f: string | null) => (f === null ? "" : `?faccao=${encodeURIComponent(f === "" ? SEM_INFO : f)}`);

  const filtrar = (f: string | null) => {
    setFaccao(f);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${busca(f)}${window.location.hash}`);
  };

  const trocar = (e: MouseEvent<HTMLAnchorElement>, p: PeriodoInfo) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (p.id === periodo) return;
    animar.current = true;
    setCascata(false);
    setPeriodo(p.id);
    window.history.replaceState(window.history.state, "", `${BASE}${p.href}${busca(filtrando ? faccao : null)}`);
  };

  useLayoutEffect(() => {
    if (!animar.current) return;
    animar.current = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Com filtro, as posições da tabela não são contíguas: troca sem deslizar.
    if (corpo.current?.dataset.filtro) return;
    const trs = Array.from(corpo.current?.querySelectorAll<HTMLTableRowElement>("tr[data-pos]") ?? []);
    if (trs.length) {
      const altura = trs[0].getBoundingClientRect().height;
      trs.forEach((tr, i) => {
        const pos = Number(tr.dataset.pos);
        const ant = Number(tr.dataset.ant) || null;
        // Sem posição anterior (estreia), a linha entra por baixo da tabela.
        const bruto = ant === null ? trs.length - 1 - i : ant - pos;
        // Limita o deslize ao espaço da própria tabela.
        const delta = Math.max(-i, Math.min(trs.length - 1 - i, bruto));
        if (!delta && ant !== null) return;
        tr.animate(
          [
            { transform: `translateY(${delta * altura}px)`, opacity: ant === null ? 0 : 0.55 },
            { transform: "translateY(0)", opacity: 1 },
          ],
          { duration: 520 + Math.min(Math.abs(delta), 14) * 22, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" },
        );
      });
    }
    podio.current?.querySelectorAll(".degrau").forEach((el, i) => {
      el.animate([{ transform: "translateY(10px)", opacity: 0.4 }, { transform: "none", opacity: 1 }], {
        duration: 420,
        delay: i * 60,
        easing: "ease-out",
        fill: "backwards",
      });
    });
  }, [periodo]);

  const resto: LinhaFiltro[] = filtrando ? linhasDaFaccao(linhas, faccao) : linhas.slice(3);
  const secundarias = resto.filter((l) => l.principal).length;
  // Com filtro a lista já é curta: mostra tudo. Sem filtro, os primeiros 50 e o botão para o resto.
  const achados: LinhaFiltro[] | null = termo ? (filtrando ? resto : linhas).filter((l) => normalizar(l.nick).includes(termo)) : null;
  const cortar = !achados && !filtrando && !tudo && linhas.length > LINHAS_INICIAIS;
  const visiveis = achados ?? (cortar ? resto.slice(0, LINHAS_INICIAIS - 3) : resto).slice(0, pronto ? undefined : LINHAS_NO_HTML - 3);
  const nomeFiltro = faccao === "" ? SEM_INFO : faccao;

  return (
    <div className="wrap main">
      <div>
        <div className="bar">
          <h2>Ranking brasileiro · {jogo.sigla}</h2>
          <nav className="chips chips-periodo" aria-label="Período da variação">
            {periodos.map((p) => {
              const n = p.semHistorico ? null : mudancasNoPeriodo(dados[p.id]);
              return (
                <a
                  key={p.id}
                  className="chip"
                  href={`${BASE}${p.href}`}
                  aria-current={p.id === periodo ? "page" : undefined}
                  onClick={(e) => trocar(e, p)}
                  title={n === null ? "Sem dados ainda para este período" : `${n} ${n === 1 ? "jogador mudou" : "jogadores mudaram"} de posição ${p.textoReal ?? p.texto}`}
                >
                  {p.rotulo}
                  <small aria-hidden="true">{n === null ? "–" : n}</small>
                  {n === null ? null : <span className="sr-only">, {n} mudanças</span>}
                </a>
              );
            })}
          </nav>
        </div>
        <p className="meta legenda-periodo" aria-live="polite">
          {info.semHistorico
            ? `Sem dados ainda para comparar ${info.texto}: o histórico de coletas ainda não cobre esse período.`
            : `Setas e variações ${info.textoReal ?? info.texto}.`}
        </p>
        {jogo.mostraFaccao && JOGOS_COM_FILTRO_RACA.has(jogo.id) && opcoes.length > 1 ? (
          <div className="filtro-faccao" role="group" aria-label={`Filtrar por ${jogo.rotuloFaccao.toLowerCase()}`}>
            <span className="filtro-rotulo">{jogo.rotuloFaccao}</span>
            <div className="filtro-opcoes chips" ref={filtroEl}>
              <button type="button" className="chip" aria-pressed={!filtrando} onClick={() => filtrar(null)}>
                Todas
                <small>{dados[periodoInicial].length + (extra?.[periodoInicial]?.length ?? 0)}</small>
              </button>
              {opcoes.map((o) => (
                <button
                  key={o.id || "sem"}
                  type="button"
                  className="chip"
                  aria-pressed={filtrando && faccao === o.id}
                  onClick={() => filtrar(o.id)}
                  style={{ "--cf": o.id ? o.cor : "var(--muted)" } as CSSProperties}
                >
                  {o.id ? <IconeFaccao jogoId={jogo.id} nome={o.id} className="filtro-img" /> : <i aria-hidden="true" />}
                  {o.id || SEM_INFO}
                  <small>{o.n}</small>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {filtrando ? (
          <p className="meta filtro-resumo" aria-live="polite">
            {resto.length === 1 ? "1 jogador" : `${resto.length} jogadores`} do top {linhas.length}{" "}
            {faccao === "" ? "sem raça, civilização ou deus informado pela fonte" : `com ${jogo.rotuloFaccao.toLowerCase()} ${nomeFiltro}`}
            {secundarias ? ` (${secundarias === 1 ? "1 como segunda raça, com o MMR dela" : `${secundarias} como segunda raça, com o MMR dela`})` : ""}
            {faccao === "" ? "" : `, em ordem de MMR na raça`}.{" "}
            <button type="button" className="link" onClick={() => filtrar(null)}>
              Ver todos
            </button>
          </p>
        ) : (
          <div ref={podio}>
            <Podio jogo={jogo} linhas={linhas.slice(0, 3)} cascata={cascata} />
          </div>
        )}
        <div className="tabela-card">
          <div className="busca-tabela" role="search">
            <span aria-hidden="true">🔎</span>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Achar um nick no top ${linhas.length}`}
              aria-label={`Achar um nick no ranking de ${jogo.sigla}`}
            />
            {achados ? (
              <small aria-live="polite">
                {achados.length === 0
                  ? "nenhum resultado"
                  : achados.length === 1
                  ? `1 resultado · #${achados[0].posicao}`
                  : `${achados.length} resultados`}
              </small>
            ) : null}
          </div>
          <table className="tabela-ranking">
            <thead>
              <tr>
                <th scope="col">#</th>
                {comVar ? (
                  <th scope="col" title="Variação de posição">
                    ±POS
                  </th>
                ) : null}
                <th scope="col">Jogador</th>
                <th scope="col" className="hide-s">
                  Tendência
                </th>
                <th scope="col" className="num">
                  {jogo.rating}
                </th>
                {comVar ? (
                  <th scope="col" className="num">
                    ±{jogo.rating}
                  </th>
                ) : null}
                <th scope="col" className="num hide-m">
                  Mundial
                </th>
              </tr>
            </thead>
            <tbody ref={corpo} data-filtro={filtrando ? "1" : undefined}>
              {visiveis.map((l, i) => (
                <tr
                  key={l.principal ? `${l.id}-${l.faccao}` : l.id}
                  data-pos={l.principal ? undefined : l.posicao}
                  data-ant={l.posicaoAnterior ?? ""}
                  className={[l.posicao === 1 || (filtrando && i === 0) ? "linha-lider" : "", achados ? "linha-achada" : "", cascata && !achados ? "entrada" : ""].join(" ").trim() || undefined}
                  style={cascata ? ({ "--i": i } as CSSProperties) : undefined}
                >
                  <td className="pos">
                    {filtrando && !achados ? (
                      // Com filtro, a posição é a da raça (pelo MMR dela); a do ranking geral fica embaixo.
                      <span className="pos-faccao" title={l.principal ? `No ranking geral, ${l.nick} está em #${l.posicao} com ${l.principal}.` : `#${l.posicao} no ranking geral`}>
                        {i + 1}
                        <small>{l.principal ? "2ª raça" : `geral #${l.posicao}`}</small>
                      </span>
                    ) : (
                      l.posicao
                    )}
                  </td>
                  {comVar ? <td>{l.principal ? <span className="same">–</span> : <VariacaoPosicao linha={l} />}</td> : null}
                  <td>
                    <div className="jog">
                      <Avatar nome={l.nick} fotoUrl={l.fotoUrl} uf={l.uf} tamanho={36} posicao={filtrando ? i + 1 : l.posicao} raca={racaAvatar(jogo.id, l)} />
                      <span className="jog-txt">
                        <span className="nick">
                          {l.faccao && !racaAvatar(jogo.id, l) ? <IconeRaca jogoId={jogo.id} nome={l.faccao} cor={l.corFaccao} rotulo={jogo.rotuloFaccao} /> : null}
                          <Link href={`/jogador/${l.slug}#${jogo.id}`}>{l.nick}</Link>
                          {/* A etiqueta "2ª raça" fica embaixo do número da posição. */}
                          {l.verificado ? (
                            <span className="selo" title="Nacionalidade verificada" aria-label="verificado">
                              ✔
                            </span>
                          ) : null}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="hide-s">
                    <Sparkline pontos={l.serie} rotulo={jogo.rating} />
                  </td>
                  <td className="num elo">{l.elo}</td>
                  {comVar ? (
                    <td className="num">
                      {l.semHistorico || (l.principal ? l.semVarRaca : l.novo) ? <span className="same">–</span> : <VariacaoElo valor={l.variacaoElo} />}
                    </td>
                  ) : null}
                  <td className="num hide-m civ">{!l.principal && l.mundial ? `${jogo.posicaoMundialEstimada ? "~" : ""}#${l.mundial}` : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {cortar ? (
          <div className="mostrar-mais">
            <button type="button" className="btn" onClick={() => setTudo(true)}>
              Mostrar mais {linhas.length - LINHAS_INICIAIS} (até o #{linhas.length})
            </button>
          </div>
        ) : !extra && totalAmpliado > linhas.length ? (
          <div className="mostrar-mais">
            <button type="button" className="btn" onClick={verTop200} disabled={baixando === "sim"} aria-busy={baixando === "sim"}>
              {baixando === "sim"
                ? "Carregando…"
                : baixando === "erro"
                ? "Não carregou. Tentar de novo"
                : `Mostrar mais ${totalAmpliado - linhas.length} (até o #${totalAmpliado})`}
            </button>
          </div>
        ) : null}
        <div className="acoes">
          <Link className="btn forte" href={`/cartoes?jogo=${jogo.id}&periodo=${periodo}`}>
            Gerar cartões deste ranking
          </Link>
        </div>
      </div>
      <Destaques linhas={dados[periodo]} naJanela={info.naJanela} titulo={`Destaques ${info.texto}`} maisElo={maisElo?.[periodo]} />
    </div>
  );
}
