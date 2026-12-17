"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CARTA,
  FORMATOS,
  FORMATOS_ABERTURA,
  FORMATOS_CAPA,
  JOGOS_VITORIAS,
  JOGO_TODOS,
  MODELOS,
  MODELOS_DE_JOGADOR,
  ehModelo,
  ehModeloGeral,
  urlAbertura,
  urlCapa,
  urlCartao,
  urlInternacional,
  urlTotal,
  urlRelatorio,
  ROTULO_RELATORIO,
  urlPartidas,
  urlVitorias,
  urlNemesis,
  JOGOS_NEMESIS,
  type FormatoCartao,
  type ModeloCartao,
} from "@/lib/cartoes-config";
import { JOGOS, PERIODOS, PERIODO_PADRAO, ehJogoId, ehPeriodo } from "@/lib/jogos";
import type { JogoId, Periodo } from "@/lib/tipos";
import { PreviaGerada } from "./CartaoGerado";
import { IconeJogo } from "./IconeJogo";
import { GeradorGif } from "./GeradorGif";
import { IconeFaccao } from "./SeloFaccao";
import { BarraColeta } from "./BarraColeta";
import { ProvedorVersao, estadoCartoes, useColetas, useVersaoCartoes } from "./PilulaColeta";
import type { DadosAnimacao } from "@/lib/animacao";
import { arquivoAnimacao } from "@/lib/arquivo-animacao";

const BASE_ESTUDIO = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

type JogadorCartao = { slug: string; nick: string; posicao: number };
/** Raça da animação do top 15 (WC3): "todas" é o ranking geral. */
const TODAS_RACAS = "todas";

/** Raças com animação própria no jogo, na ordem em que vieram da página (a ordem do jogo). */
/** Índice das animações que a página manda: os dados de cada uma ficam em /cartoes/animacao/<arquivo>.json. */
export type IndiceAnimacoes = Record<string, { jogoId: JogoId; raca: string | null }>;

/**
 * Baixa os dados da animação só quando ela é aberta e mostra o gerador.
 * A versão dos cartões no ar vai na URL e nas dependências: sem ela o navegador (com o cache de
 * 10 min do GitHub Pages) e a própria página aberta seguiam gerando o vídeo com os dados da coleta
 * anterior até alguém recarregar a página (o que acontecia direto no celular, onde a aba fica aberta).
 */
function AnimacaoSobDemanda({ chave }: { chave: string }) {
  const versao = useVersaoCartoes();
  const [carga, setCarga] = useState<{ dados: DadosAnimacao; versao: string; chave: string } | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    // Enquanto confere a versão no ar (null), espera para não baixar duas vezes.
    if (versao === null) return;
    let vivo = true;
    const v = versao ? `?v=${encodeURIComponent(versao)}` : "";
    fetch(`${BASE_ESTUDIO}/cartoes/animacao/${arquivoAnimacao(chave)}${v}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: DadosAnimacao) => {
        if (!vivo) return;
        setErro(false);
        setCarga({ dados: d, versao, chave });
      })
      .catch(() => vivo && setErro(true));
    return () => {
      vivo = false;
    };
  }, [chave, versao]);
  // Só mostra os dados desta animação: ao trocar de período ou jogo, os da anterior não montam o gerador
  // com a chave nova (antes ele carregava as fotos dos jogadores errados e ficava com elas).
  const atual = carga?.chave === chave ? carga : null;
  if (erro && !atual) return <p className="pauta-vazia">Não deu para carregar a animação. Recarregue a página para tentar de novo.</p>;
  if (!atual) return <p className="meta animacao-carregando">Carregando a animação…</p>;
  // A chave remonta o gerador quando chegam dados novos (fotos e ícones são carregados na montagem).
  return <GeradorGif key={`${chave}|${atual.versao}`} dados={atual.dados} />;
}

function racasDaAnimacao(animacoes: IndiceAnimacoes, jogo: JogoId): string[] {
  const racas: string[] = [];
  for (const [k, a] of Object.entries(animacoes)) {
    if (a.jogoId === jogo && a.raca && k.startsWith(`${jogo}|`) && !racas.includes(a.raca)) racas.push(a.raca);
  }
  return racas;
}

function Opcoes<T extends string>({
  legenda,
  opcoes,
  valor,
  aoMudar,
  marcador,
}: {
  legenda: string;
  opcoes: { id: T; rotulo: string; icone?: JogoId; raca?: JogoId }[];
  valor: T;
  aoMudar: (v: T) => void;
  /** Bolinha no fim da pílula: verde se os cartões dela estão com a última coleta, amarela se não. */
  marcador?: (id: T) => "em-dia" | "atrasado" | null;
}) {
  return (
    <fieldset>
      <legend>{legenda}</legend>
      <div className="opcoes">
        {opcoes.map((o) => (
          <button key={o.id} type="button" aria-pressed={o.id === valor} onClick={() => aoMudar(o.id)}>
            {o.icone ? <IconeJogo id={o.icone} /> : null}
            {o.raca ? <IconeFaccao jogoId={o.raca} nome={o.id} className="opcao-raca" /> : null}
            {o.rotulo}
            {(() => {
              const m = marcador?.(o.id);
              return m ? (
                <span className={`marcador-coleta ${m}`} role="img" aria-label={m === "em-dia" ? "atualizado" : "desatualizado"} title={m === "em-dia" ? "Cartões atualizados" : "Cartões desatualizados"} />
              ) : null;
            })()}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Prévia de um cartão, com esqueleto enquanto a imagem carrega. A prévia mostra a cópia WebP
 * (gerada no build ao lado de cada PNG, ~95% menor) e o botão de baixar entrega o PNG.
 * Se a WebP não abrir, a prévia cai no PNG.
 */
function Previa({
  src,
  largura,
  altura,
  rotulo,
  medida,
  arquivo,
  classe,
}: {
  src: string;
  largura: number;
  altura: number;
  rotulo: string;
  medida: string;
  arquivo: string;
  classe: string;
}) {
  const [pronto, setPronto] = useState(false);
  const [semWebp, setSemWebp] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // A versão dos cartões no ar vai na URL: sem ela o navegador (e o cache de 10 min do GitHub
  // Pages) seguia mostrando o PNG da coleta anterior mesmo depois da publicação nova.
  const versao = useVersaoCartoes();
  const v = versao ? `?v=${encodeURIComponent(versao)}` : "";
  const comWebp = !semWebp && src.endsWith(".png");
  const previa = (comWebp ? src.replace(/\.png$/, ".webp") : src) + v;
  useEffect(() => {
    // A imagem pode ter carregado (ou falhado) antes de o React assumir a página.
    const el = img.current;
    if (el?.complete && el.naturalWidth > 0) setPronto(true);
    else if (el?.complete && comWebp) setSemWebp(true);
  }, [src, previa, comWebp]);
  return (
    <div className={`previa ${classe}`}>
      <div className={`previa-moldura${pronto ? " pronta" : ""}`} style={{ aspectRatio: `${largura} / ${altura}` }}>
        {pronto ? null : <span className="esq previa-esq" aria-hidden="true" />}
        {/* Espera saber a versão no ar (uma busca curta) para não baixar duas vezes. */}
        {versao === null ? null : (
        // eslint-disable-next-line @next/next/no-img-element -- a imagem já é o PNG final
        <img
          ref={img}
          src={previa}
          width={largura}
          height={altura}
          alt={`Prévia do cartão ${rotulo}`}
          onLoad={() => setPronto(true)}
          onError={() => (comWebp ? setSemWebp(true) : undefined)}
        />
        )}
      </div>
      <p>
        <b>{rotulo}</b> · {medida}
      </p>
      <a className="btn" href={src + v} download={arquivo}>
        Baixar PNG
      </a>
    </div>
  );
}


/** Aba do painel: um jogo, ou "todos" (os cartões que juntam os jogos). */
type Aba = JogoId | typeof JOGO_TODOS;

/** Um formato para baixar direto da grade. */
type Baixar = { id: string; rotulo: string; src: string; arquivo: string };

/** Um cartão da grade do painel. */
type ItemPainel = {
  modelo: ModeloCartao;
  rotulo: string;
  /** Texto curto embaixo do nome: o período em uso, "sem período" ou "gerado na hora". */
  detalhe: string;
  /** Miniatura (o PNG do feed; a grade mostra a cópia WebP). Sem ela, um ícone no lugar. */
  miniatura: string | null;
  /** Selo sobre a miniatura (ex.: "▶ 15 s" nas animações). */
  selo?: string;
  baixar: Baixar[];
};

const NOME_PERIODO: Record<Periodo, string> = { "24h": "dia", "48h": "48h", "7d": "semana", "30d": "mes" };
/** Modelos que só existem juntando os jogos (aba "Todos os jogos"). */
const SO_TODOS: ModeloCartao[] = ["relatorio", "abertura", "total"];

function rotuloModelo(m: ModeloCartao) {
  return MODELOS.find((x) => x.id === m)?.rotulo ?? m;
}

/** Os cartões de uma aba, na ordem da grade, com as URLs do período escolhido. */
function itensDaAba(aba: Aba, periodo: Periodo): ItemPainel[] {
  const per = PERIODOS.find((x) => x.id === periodo)?.rotulo ?? periodo;
  const tres = (url: (f: FormatoCartao) => string, nome: string): Baixar[] =>
    FORMATOS.map((f) => ({ id: f.id, rotulo: { stories: "Stories", feed: "Feed", horizontal: "16:9" }[f.id], src: url(f.id), arquivo: `${nome}-${f.id}.png` }));
  const item = (modelo: ModeloCartao, detalhe: string, baixar: Baixar[], miniatura?: string | null): ItemPainel => ({
    modelo,
    rotulo: rotuloModelo(modelo),
    detalhe,
    baixar,
    miniatura: miniatura === undefined ? (baixar.find((b) => b.id === "feed")?.src ?? null) : miniatura,
  });
  if (aba === JOGO_TODOS) {
    return [
      // O relatório acompanha o período: do dia (24 h), de 48 h, da semana (7 dias) ou do mês (30 dias).
      {
        ...item("relatorio", periodo === "24h" ? "últimas 24 h" : periodo === "48h" ? "últimas 48 h" : per, tres((f) => urlRelatorio(f, periodo), { "24h": "topbr-relatorio-do-dia", "48h": "topbr-relatorio-48h", "7d": "topbr-relatorio-da-semana", "30d": "topbr-relatorio-do-mes" }[periodo])),
        rotulo: ROTULO_RELATORIO[periodo],
      },
      item(
        "abertura",
        per,
        FORMATOS_ABERTURA.map((f) => ({ id: f.id, rotulo: f.id === "stories" ? "Stories" : "Feed 4:5", src: urlAbertura(periodo, f.id), arquivo: `topbr-abertura-${NOME_PERIODO[periodo]}-${f.id}.png` })),
      ),
      item("subiu", per, tres((f) => urlCartao(JOGO_TODOS, periodo, "subiu", f), `topbr-todos-${periodo}-subiu`)),
      item("caiu", per, tres((f) => urlCartao(JOGO_TODOS, periodo, "caiu", f), `topbr-todos-${periodo}-caiu`)),
      item("total", "sem período", tres((f) => urlTotal(f), "topbr-brasileiros-nas-rankeds")),
    ];
  }
  const j = aba;
  const itens = [
    item("top10", per, tres((f) => urlCartao(j, periodo, "top10", f), `topbr-${j}-${periodo}-top10`)),
    item(
      "capa",
      "sem período",
      FORMATOS_CAPA.map((f) => ({ id: f.id, rotulo: { stories: "Stories", feed: "Feed 4:5", horizontal: "16:9" }[f.id], src: urlCapa(j, f.id), arquivo: `topbr-${j}-capa-semana-${f.id}.png` })),
    ),
    item("subiu", per, tres((f) => urlCartao(j, periodo, "subiu", f), `topbr-${j}-${periodo}-subiu`)),
    item("caiu", per, tres((f) => urlCartao(j, periodo, "caiu", f), `topbr-${j}-${periodo}-caiu`)),
    item("internacional", "sem período", tres((f) => urlInternacional(j, f), `topbr-${j}-top15-internacional`)),
  ];
  if (JOGOS_VITORIAS.includes(j)) {
    itens.push(item("vitorias", "sem período", tres((f) => urlVitorias(j, f), `topbr-${j}-quem-mais-vence`)));
    itens.push(item("partidas", "sem período", tres((f) => urlPartidas(j, f), `topbr-${j}-quem-mais-joga`)));
  }
  // Nêmesis: 24 horas, 48 horas, semana ou mês (o mesmo período escolhido no estúdio).
  if (JOGOS_NEMESIS.includes(j)) {
    const pn = periodo;
    for (const o of ["br", "int"] as const)
      itens.push(
        item(
          o === "br" ? "nemesis-br" : "nemesis-int",
          per,
          (["stories", "feed", "horizontal"] as const).map((f) => ({ id: f, rotulo: { stories: "Stories", feed: "Feed", horizontal: "16:9" }[f], src: urlNemesis(j, o, f, pn), arquivo: `topbr-${j}-nemesis-${o}-${NOME_PERIODO[pn]}-${f}.png` })),
        ),
      );
  }
  // Gerados na hora no navegador: abrem embaixo da grade.
  itens.push(item("carta", "gerada na hora", [], null));
  // Animações: a miniatura é o cartão estático equivalente (o quadro final do vídeo é igual ao Top 15).
  itens.push({ ...item("animacao", per, [], urlCartao(j, periodo, "top10", "feed")), selo: "▶ 15 s" });
  itens.push({ ...item("animacao-internacional", per, [], urlInternacional(j, "feed")), selo: "▶ 15 s" });
  return itens;
}

/** Modelo vale na aba? (Ex.: "Quem mais vence" não existe no SC2; o relatório só na aba de todos.) */
function modeloNaAba(m: ModeloCartao, aba: Aba): boolean {
  return itensDaAba(aba, PERIODO_PADRAO).some((x) => x.modelo === m);
}

/** Miniatura da grade: a cópia WebP do PNG, com a versão no ar; cai no PNG se a WebP não abrir. */
function Miniatura({ src, rotulo, selo }: { src: string | null; rotulo: string; selo?: string }) {
  const versao = useVersaoCartoes();
  const [semWebp, setSemWebp] = useState(false);
  const [pronto, setPronto] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  const v = versao ? `?v=${encodeURIComponent(versao)}` : "";
  const url = src ? (!semWebp ? src.replace(/\.png$/, ".webp") : src) + v : "";
  useEffect(() => {
    const el = img.current;
    if (el?.complete && el.naturalWidth > 0) setPronto(true);
    else if (el?.complete && !semWebp) setSemWebp(true);
  }, [url, semWebp]);
  if (!src) {
    return (
      <span className="painel-mini painel-mini-icone" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {rotulo === "carta" ? (
            <>
              <rect x="5" y="3" width="14" height="18" rx="2" />
              <circle cx="12" cy="10" r="3" />
              <path d="M8 17c.8-2 2.2-3 4-3s3.2 1 4 3" />
            </>
          ) : (
            <>
              <circle cx="12" cy="12" r="9" />
              <path d="M10 8.5v7l6-3.5z" fill="currentColor" />
            </>
          )}
        </svg>
      </span>
    );
  }
  return (
    <span className={`painel-mini${pronto ? " pronta" : ""}`}>
      {pronto ? null : <span className="esq previa-esq" aria-hidden="true" />}
      {versao === null ? null : (
        // eslint-disable-next-line @next/next/no-img-element -- miniatura do PNG final
        <img
          ref={img}
          src={url}
          alt=""
          loading="lazy"
          onLoad={() => setPronto(true)}
          onError={() => (!semWebp ? setSemWebp(true) : undefined)}
        />
      )}
      {selo ? <span className="painel-selo">{selo}</span> : null}
    </span>
  );
}

export function EsqueletoEstudio() {
  return (
    <div className="estudio" role="status" aria-label="Carregando o estúdio">
      <i className="esq esq-botoes" aria-hidden="true" style={{ height: 52 }} />
      <div className="painel-grade" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <i key={i} className="esq previa-esq solta" style={{ aspectRatio: "1" }} />
        ))}
      </div>
    </div>
  );
}

export function EstudioCartoes({
  jogadores,
  animacoes,
}: {
  jogadores: Record<JogoId, JogadorCartao[]>;
  animacoes: IndiceAnimacoes;
}) {
  const busca = useSearchParams();
  const j = busca.get("jogo") ?? "";
  const p = busca.get("periodo") ?? "";
  // Links antigos: destaque do jogador abre a carta; a capa do ranking por período virou a capa de abertura.
  const mBruto = busca.get("modelo") ?? "";
  const m = mBruto === "jogador" ? "carta" : mBruto === "capa-periodo" ? "abertura" : mBruto;
  const jg = busca.get("jogador") ?? "";
  const rc = busca.get("raca") ?? "";
  const modeloUrl: ModeloCartao = ehModelo(m) ? m : "top10";
  // A aba vem do jogo da URL; modelos que só existem juntando os jogos abrem a aba "Todos os jogos".
  const abaUrl: Aba = SO_TODOS.includes(modeloUrl) || (j === JOGO_TODOS && ehModeloGeral(modeloUrl)) ? JOGO_TODOS : ehJogoId(j) ? j : JOGOS[0].id;
  const abaInicial: Aba = modeloNaAba(modeloUrl, abaUrl) ? abaUrl : ehJogoId(j) ? j : JOGOS[0].id;
  const [aba, setAba] = useState<Aba>(abaInicial);
  const todos = aba === JOGO_TODOS;
  // O que depende de um jogo só (lista de jogadores, carta, animação) usa o jogo da aba.
  const jogo: JogoId = todos ? JOGOS[0].id : aba;
  const [periodo, setPeriodo] = useState<Periodo>(ehPeriodo(p) ? p : PERIODO_PADRAO);
  const [modelo, setModelo] = useState<ModeloCartao>(modeloNaAba(modeloUrl, abaInicial) ? modeloUrl : todos ? "relatorio" : "top10");
  const jogoDaUrl: JogoId = ehJogoId(j) ? j : JOGOS[0].id;
  const [jogador, setJogador] = useState<string>(
    jogadores[jogoDaUrl].some((x) => x.slug === jg) ? jg : jogadores[jogoDaUrl][0]?.slug ?? "",
  );
  // Jogador pedido pela URL que não está no ranking (top 100) do jogo agora.
  const [foraDoTop, setForaDoTop] = useState<boolean>(
    MODELOS_DE_JOGADOR.includes(m as ModeloCartao) && /^[a-z0-9-]+$/.test(jg) && !jogadores[jogoDaUrl].some((x) => x.slug === jg),
  );
  const [medidaWc3, setMedidaWc3] = useState<"nivel" | "mmr">(busca.get("medida") === "mmr" ? "mmr" : "nivel");
  // Animação BR do WC3: pelo MMR (padrão, a ordem do site) ou pelo nível da W3Champions.
  const [medidaBr, setMedidaBr] = useState<"nivel" | "mmr">(busca.get("medida") === "nivel" ? "nivel" : "mmr");
  const [racaEscolhida, setRaca] = useState<string>(racasDaAnimacao(animacoes, jogoDaUrl).includes(rc) ? rc : TODAS_RACAS);
  const detalhe = useRef<HTMLDivElement>(null);

  const atualizar = (novo: { aba?: Aba; periodo?: Periodo; modelo?: ModeloCartao; jogador?: string; raca?: string; medida?: "nivel" | "mmr"; medidaBr?: "nivel" | "mmr" }) => {
    const estado = { aba, periodo, modelo, jogador, raca: racaEscolhida, medida: medidaWc3, medidaBr, ...novo };
    // Trocou de aba e o modelo não existe nela: abre o primeiro cartão da aba.
    if (!modeloNaAba(estado.modelo, estado.aba)) estado.modelo = estado.aba === JOGO_TODOS ? "relatorio" : "top10";
    const jogoEstado: JogoId = estado.aba === JOGO_TODOS ? JOGOS[0].id : estado.aba;
    // Ao trocar de jogo, mantém o jogador se ele também estiver no novo ranking.
    if (novo.aba && !jogadores[jogoEstado].some((x) => x.slug === estado.jogador)) estado.jogador = jogadores[jogoEstado][0]?.slug ?? "";
    // A raça vale para o jogo em que foi escolhida; em outro jogo volta para "todas".
    if (!racasDaAnimacao(animacoes, jogoEstado).includes(estado.raca)) estado.raca = TODAS_RACAS;
    setAba(estado.aba);
    setPeriodo(estado.periodo);
    setModelo(estado.modelo);
    setJogador(estado.jogador);
    setRaca(estado.raca);
    setMedidaWc3(estado.medida);
    setMedidaBr(estado.medidaBr);
    if (novo.aba || novo.jogador) setForaDoTop(false);
    const extra = MODELOS_DE_JOGADOR.includes(estado.modelo)
      ? `&jogador=${estado.jogador}`
      : estado.modelo === "animacao" && (estado.raca !== TODAS_RACAS || (jogoEstado === "wc3" && estado.medidaBr === "nivel"))
        ? `${estado.raca !== TODAS_RACAS ? `&raca=${encodeURIComponent(estado.raca)}` : ""}${jogoEstado === "wc3" && estado.medidaBr === "nivel" ? "&medida=nivel" : ""}`
        : estado.modelo === "animacao-internacional" && jogoEstado === "wc3" && estado.medida === "mmr"
          ? "&medida=mmr"
          : "";
    window.history.replaceState(null, "", `?jogo=${estado.aba}&periodo=${estado.periodo}&modelo=${estado.modelo}${extra}`);
  };

  const abrir = (m: ModeloCartao) => {
    atualizar({ modelo: m });
    // Leva até as prévias grandes, logo abaixo da grade.
    requestAnimationFrame(() => detalhe.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const itens = itensDaAba(aba, periodo);
  const ehJogador = MODELOS_DE_JOGADOR.includes(modelo);
  const ehCarta = modelo === "carta";
  const ehCapa = modelo === "capa";
  const ehAbertura = modelo === "abertura";
  const ehAnimacao = modelo === "animacao";
  // Top 15 internacional em animação (inglês): no WC3, pelo nível da W3Champions.
  const ehAnimacaoIntl = modelo === "animacao-internacional";
  const chaveIntl = `intl|${jogo}|${periodo}${jogo === "wc3" && medidaWc3 === "mmr" ? "|mmr" : ""}`;
  // WC3: a animação também sai por raça, com a posição na raça como no filtro do site.
  const racas = ehAnimacao ? racasDaAnimacao(animacoes, jogo) : [];
  const raca = racas.includes(racaEscolhida) ? racaEscolhida : TODAS_RACAS;
  const nivelBr = jogo === "wc3" && medidaBr === "nivel";
  const chaveAnimacao = `${jogo}|${periodo}${raca === TODAS_RACAS ? "" : `|${raca}`}${nivelBr ? "|nivel" : ""}`;
  const coletas = useColetas();
  const todosIds = JOGOS.map((x) => x.id);
  const marca = (jogos: JogoId[]) => estadoCartoes(coletas.ultima, coletas.cartoes, jogos);
  const escolhido = itens.find((x) => x.modelo === modelo);
  const titulo = `${escolhido?.rotulo ?? rotuloModelo(modelo)} · ${todos ? "todos os jogos" : JOGOS.find((x) => x.id === jogo)?.sigla}${escolhido ? ` · ${escolhido.detalhe}` : ""}`;

  return (
    <ProvedorVersao versao={coletas.conferido ? (coletas.cartoes?.geradoEm ?? "") : null}>
      <BarraColeta jogo={todos ? null : jogo} ultima={coletas.ultima} cartoes={coletas.cartoes} />
      <div className="estudio">
        {/* No celular, jogo e período ficam grudados no topo enquanto a grade de modelos está na tela. */}
        <div className="estudio-grade">
        <div className="estudio-fixo">
        <div className="painel-abas" role="tablist" aria-label="Jogo">
          {[...JOGOS.map((x) => ({ id: x.id as Aba, rotulo: x.sigla, icone: x.id as JogoId | null })), { id: JOGO_TODOS as Aba, rotulo: "Todos os jogos", icone: null }].map((o) => {
            const mc = marca(o.id === JOGO_TODOS ? todosIds : [o.id as JogoId]);
            return (
              <button key={o.id} type="button" role="tab" aria-selected={o.id === aba} onClick={() => atualizar({ aba: o.id })}>
                {o.icone ? <IconeJogo id={o.icone} /> : null}
                {o.rotulo}
                {mc ? <span className={`marcador-coleta ${mc}`} role="img" aria-label={mc === "em-dia" ? "atualizado" : "desatualizado"} title={mc === "em-dia" ? "Cartões atualizados" : "Cartões desatualizados"} /> : null}
              </button>
            );
          })}
        </div>
        <div className="controles painel-periodo">
          <Opcoes legenda="Período" opcoes={PERIODOS.map((x) => ({ id: x.id, rotulo: x.rotulo }))} valor={periodo} aoMudar={(v) => atualizar({ periodo: v })} />
        </div>
        </div>
        <ul className="painel-grade">
          {itens.map((it) => (
            <li key={it.modelo} className={`painel-item${it.modelo === modelo ? " escolhido" : ""}`}>
              <button type="button" className="painel-abrir" aria-pressed={it.modelo === modelo} onClick={() => abrir(it.modelo)} title="Ver as prévias grandes">
                <Miniatura src={it.miniatura} rotulo={it.modelo === "carta" ? "carta" : "animacao"} selo={it.selo} />
                <b>{it.rotulo}</b>
                <small>{it.detalhe}</small>
              </button>
              <BaixarLinks itens={it.baixar} aoAbrir={() => abrir(it.modelo)} marcador={marca(todos ? todosIds : [jogo])} />
            </li>
          ))}
        </ul>
        </div>
        <div className="painel-detalhe" ref={detalhe}>
          <h2 className="painel-titulo">{titulo}</h2>
          {ehJogador && jogadores[jogo].length ? (
            <label className="campo painel-jogador">
              <span>Jogador</span>
              <select value={jogador} onChange={(e) => atualizar({ jogador: e.target.value })}>
                {jogadores[jogo].map((x) => (
                  <option key={x.slug} value={x.slug}>
                    {`#${x.posicao} ${x.nick}`}
                  </option>
                ))}
              </select>
              <small className="pedir">Todos do top {jogadores[jogo].length} do ranking, gerados na hora.</small>
            </label>
          ) : null}
          {ehAnimacao ? (
            <div className="animacao-coluna">
              {/* WC3: ordem pelo MMR ou pelo nível da W3Champions (como no internacional) e ranking por raça, logo acima da prévia. */}
              {jogo === "wc3" ? (
                <div className="seletor-raca">
                  <Opcoes
                    legenda="Ordem e número"
                    opcoes={[
                      { id: "mmr" as const, rotulo: "MMR" },
                      { id: "nivel" as const, rotulo: "Nível W3Champions" },
                    ]}
                    valor={medidaBr}
                    aoMudar={(v) => atualizar({ medidaBr: v })}
                  />
                </div>
              ) : null}
              {racas.length ? (
                <div className="seletor-raca">
                  <Opcoes
                    legenda="Ranking por raça"
                    opcoes={[{ id: TODAS_RACAS, rotulo: "Todas" }, ...racas.map((r) => ({ id: r, rotulo: r, raca: jogo }))]}
                    valor={raca}
                    aoMudar={(v) => atualizar({ raca: v })}
                  />
                </div>
              ) : null}
              <AnimacaoSobDemanda key={chaveAnimacao} chave={chaveAnimacao} />
            </div>
          ) : ehAnimacaoIntl ? (
            <div className="animacao-coluna">
              {jogo === "wc3" ? (
                <div className="seletor-raca">
                  <Opcoes
                    legenda="Ordem e número"
                    opcoes={[
                      { id: "nivel" as const, rotulo: "Nível W3Champions" },
                      { id: "mmr" as const, rotulo: "MMR" },
                    ]}
                    valor={medidaWc3}
                    aoMudar={(v) => atualizar({ medida: v })}
                  />
                </div>
              ) : null}
              <AnimacaoSobDemanda key={chaveIntl} chave={chaveIntl} />
            </div>
          ) : ehJogador && (foraDoTop || jogadores[jogo].length === 0) ? (
            <div className="previas unica">
              <div className="pedido-cartao">
                <p className="meta">
                  {foraDoTop
                    ? "Este jogador não está no top do ranking deste jogo agora. Os cartões de jogador saem para quem está no ranking."
                    : "Ainda não há jogadores no ranking deste jogo."}
                </p>
              </div>
            </div>
          ) : ehCarta ? (
            <div className="previas so-feed carta">
              <PreviaGerada
                key={`carta-${jogo}-${jogador}`}
                jogo={jogo}
                slug={jogador}
                periodo="7d"
                modelo="carta"
                largura={CARTA.largura}
                altura={CARTA.altura}
                rotulo="Carta do jogador 4:5"
                medida={`${CARTA.largura}×${CARTA.altura}`}
                arquivo={`topbr-carta-${jogo}-${jogador}.png`}
                classe="feed"
              />
            </div>
          ) : escolhido ? (
            <div className="previas">
              {escolhido.baixar.map((b) => {
                const f = (ehCapa ? FORMATOS_CAPA : ehAbertura ? FORMATOS_ABERTURA : FORMATOS).find((x) => x.id === b.id)!;
                return <Previa key={b.src} src={b.src} largura={f.largura} altura={f.altura} rotulo={f.rotulo} medida={f.medida} arquivo={b.arquivo} classe={f.id} />;
              })}
            </div>
          ) : null}
        </div>
      </div>
    </ProvedorVersao>
  );
}

/**
 * Links de baixar direto da grade (com a versão no ar); os gerados na hora só abrem embaixo.
 * `marcador`: bolinha verde se os PNGs no ar têm a última coleta dos jogos do cartão, amarela se não.
 */
function BaixarLinks({ itens, aoAbrir, marcador }: { itens: Baixar[]; aoAbrir: () => void; marcador?: "em-dia" | "atrasado" | null }) {
  const versao = useVersaoCartoes();
  const v = versao ? `?v=${encodeURIComponent(versao)}` : "";
  if (!itens.length) {
    return (
      <div className="painel-baixar">
        <button type="button" onClick={aoAbrir}>
          Abrir
        </button>
      </div>
    );
  }
  return (
    <div className="painel-baixar" aria-label="Baixar PNG">
      {itens.map((b) => (
        <a key={b.id} href={b.src + v} download={b.arquivo} title={`Baixar ${b.rotulo} (PNG)`}>
          {b.rotulo}
          {marcador ? (
            <span
              className={`marcador-coleta ${marcador}`}
              role="img"
              aria-label={marcador === "em-dia" ? "atualizado" : "desatualizado"}
              title={marcador === "em-dia" ? "Este PNG já tem a última coleta" : "Este PNG ainda é da coleta anterior: o novo sai em uns minutos"}
            />
          ) : null}
        </a>
      ))}
    </div>
  );
}
