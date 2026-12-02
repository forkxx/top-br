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
  urlMundial,
  urlTotal,
  urlPontos,
  urlRelatorio,
  urlPartidas,
  urlVitorias,
  type ModeloCartao,
} from "@/lib/cartoes-config";
import { JOGOS, PERIODOS, PERIODO_PADRAO, ehJogoId, ehPeriodo } from "@/lib/jogos";
import type { JogoId, Periodo } from "@/lib/tipos";
import { PreviaGerada, useLegendaGerada } from "./CartaoGerado";
import { IconeJogo } from "./IconeJogo";
import { GeradorGif } from "./GeradorGif";
import { IconeFaccao } from "./SeloFaccao";
import { BarraColeta } from "./BarraColeta";
import { PilulaColeta, ProvedorVersao, estadoCartoes, useColetas, useVersaoCartoes } from "./PilulaColeta";
import type { DadosAnimacao } from "@/lib/animacao";

type JogadorCartao = { slug: string; nick: string; posicao: number };
/** Jogo escolhido no estúdio: um jogo, ou "todos" (só nos modelos gerais: quem subiu e quem caiu). */
type JogoEscolhido = JogoId | typeof JOGO_TODOS;
/** Raça da animação do top 15 (WC3): "todas" é o ranking geral. */
const TODAS_RACAS = "todas";

/** Raças com animação própria no jogo, na ordem em que vieram da página (a ordem do jogo). */
function racasDaAnimacao(animacoes: Record<string, DadosAnimacao>, jogo: JogoId): string[] {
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

export function EsqueletoEstudio() {
  return (
    <div className="estudio" role="status" aria-label="Carregando o estúdio">
      <div className="controles" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="esq-grupo">
            <i className="esq esq-rotulo" />
            <i className="esq esq-botoes" />
          </div>
        ))}
        <i className="esq esq-legenda" />
      </div>
      <div className="previas" aria-hidden="true">
        <i className="esq previa-esq solta" style={{ aspectRatio: "1" }} />
        <i className="esq previa-esq solta story" style={{ aspectRatio: "9 / 16" }} />
      </div>
    </div>
  );
}

export function EstudioCartoes({
  legendas,
  jogadores,
  animacoes,
}: {
  legendas: Record<string, string>;
  jogadores: Record<JogoId, JogadorCartao[]>;
  animacoes: Record<string, DadosAnimacao>;
}) {
  const busca = useSearchParams();
  const j = busca.get("jogo") ?? "";
  const p = busca.get("periodo") ?? "";
  // Links antigos do destaque do jogador (modelo removido) abrem a carta do jogador.
  const m = busca.get("modelo") === "jogador" ? "carta" : busca.get("modelo") ?? "";
  const jg = busca.get("jogador") ?? "";
  const rc = busca.get("raca") ?? "";
  // "Quem mais vence" não existe no SC2: um link com os dois abre o primeiro jogo que tem.
  const jogoInicial: JogoId = ehJogoId(j) && !((m === "vitorias" || m === "partidas") && !JOGOS_VITORIAS.includes(j)) ? j : JOGOS[0].id;
  const [jogoEscolhido, setJogo] = useState<JogoEscolhido>(j === JOGO_TODOS && ehModeloGeral(m) ? JOGO_TODOS : jogoInicial);
  const todos = jogoEscolhido === JOGO_TODOS;
  // Para o que depende de um jogo só (lista de jogadores, capa, carta), "todos" vale como o primeiro jogo.
  const jogo: JogoId = todos ? JOGOS[0].id : (jogoEscolhido as JogoId);
  const [periodo, setPeriodo] = useState<Periodo>(ehPeriodo(p) ? p : PERIODO_PADRAO);
  const [modelo, setModelo] = useState<ModeloCartao>(ehModelo(m) ? m : "top10");
  const [jogador, setJogador] = useState<string>(
    jogadores[jogoInicial].some((x) => x.slug === jg) ? jg : jogadores[jogoInicial][0]?.slug ?? "",
  );
  // Jogador pedido pela URL que não está no ranking (top 100) do jogo agora.
  const [foraDoTop, setForaDoTop] = useState<boolean>(
    MODELOS_DE_JOGADOR.includes(m as ModeloCartao) && /^[a-z0-9-]+$/.test(jg) && !jogadores[jogoInicial].some((x) => x.slug === jg),
  );
  const [copiado, setCopiado] = useState<"" | "ok" | "erro">("");
  const [medidaWc3, setMedidaWc3] = useState<"nivel" | "mmr">(busca.get("medida") === "mmr" ? "mmr" : "nivel");
  const [racaEscolhida, setRaca] = useState<string>(racasDaAnimacao(animacoes, jogoInicial).includes(rc) ? rc : TODAS_RACAS);

  const atualizar = (novo: { jogo?: JogoEscolhido; periodo?: Periodo; modelo?: ModeloCartao; jogador?: string; raca?: string; medida?: "nivel" | "mmr" }) => {
    const estado = { jogo: jogoEscolhido, periodo, modelo, jogador, raca: racaEscolhida, medida: medidaWc3, ...novo };
    // "Todos os jogos" só existe em quem subiu e quem caiu; nos outros modelos volta para o primeiro jogo.
    if (estado.jogo === JOGO_TODOS && !ehModeloGeral(estado.modelo)) estado.jogo = JOGOS[0].id;
    // "Quem mais vence" só existe nos jogos com vitórias e derrotas na fonte (o SC2 fica de fora).
    if ((estado.modelo === "vitorias" || estado.modelo === "partidas") && !JOGOS_VITORIAS.includes(estado.jogo as JogoId)) estado.jogo = JOGOS_VITORIAS[0];
    // Ao trocar de jogo, mantém o jogador se ele também estiver no novo ranking.
    if (novo.jogo && estado.jogo !== JOGO_TODOS && !jogadores[estado.jogo].some((x) => x.slug === estado.jogador)) {
      estado.jogador = jogadores[estado.jogo][0]?.slug ?? "";
    }
    setJogo(estado.jogo);
    setPeriodo(estado.periodo);
    setModelo(estado.modelo);
    setJogador(estado.jogador);
    // A raça vale para o jogo em que foi escolhida; em outro jogo volta para "todas".
    if (estado.jogo === JOGO_TODOS || !racasDaAnimacao(animacoes, estado.jogo).includes(estado.raca)) estado.raca = TODAS_RACAS;
    setRaca(estado.raca);
    setMedidaWc3(estado.medida);
    setCopiado("");
    if (novo.jogo || novo.jogador) setForaDoTop(false);
    const extra = MODELOS_DE_JOGADOR.includes(estado.modelo)
      ? `&jogador=${estado.jogador}`
      : estado.modelo === "animacao" && estado.raca !== TODAS_RACAS
        ? `&raca=${encodeURIComponent(estado.raca)}`
        : estado.modelo === "animacao-internacional" && estado.jogo === "wc3" && estado.medida === "mmr"
          ? "&medida=mmr"
          : "";
    window.history.replaceState(null, "", `?jogo=${estado.jogo}&periodo=${estado.periodo}&modelo=${estado.modelo}${extra}`);
  };

  const ehJogador = MODELOS_DE_JOGADOR.includes(modelo);
  const ehCarta = modelo === "carta";
  // Cartões de jogador: gerados na hora no navegador, para qualquer jogador do ranking.
  const legendaJogador = useLegendaGerada(jogo, jogador, periodo, "carta", ehJogador && !foraDoTop);
  const ehCapa = modelo === "capa";
  const ehAbertura = modelo === "abertura";
  const ehAnimacao = modelo === "animacao";
  // Top 15 internacional em animação (inglês): no WC3, pelo nível da W3Champions.
  const ehAnimacaoIntl = modelo === "animacao-internacional";
  // WC3: versão pelo nível da W3Champions (padrão) ou pelo MMR.
  const chaveIntl = `intl|${jogo}|${periodo}${jogo === "wc3" && medidaWc3 === "mmr" ? "|mmr" : ""}`;
  // WC3: a animação também sai por raça, com a posição na raça como no filtro do site.
  const racas = ehAnimacao && !todos ? racasDaAnimacao(animacoes, jogo) : [];
  const raca = racas.includes(racaEscolhida) ? racaEscolhida : TODAS_RACAS;
  const chaveAnimacao = `${jogo}|${periodo}${raca === TODAS_RACAS ? "" : `|${raca}`}`;
  const ehMundial = modelo === "mundial";
  // Brasileiros nas rankeds: sempre todos os jogos, sem período.
  const ehTotal = modelo === "total";
  const ehInternacional = modelo === "internacional";
  // Quem mais vence e Quem mais joga: por jogo, sem período (vitórias e derrotas da coleta atual).
  const ehVitorias = modelo === "vitorias" || modelo === "partidas";
  // Ganhos e perdas: sempre todos os jogos juntos, só o período muda.
  const ehPontos = modelo === "pontos";
  // Relatório do dia: sempre todos os jogos e as últimas 24 h.
  const ehRelatorio = modelo === "relatorio";
  const semJogo = ehAbertura || ehMundial || ehTotal || ehPontos || ehRelatorio;
  const legenda =
    (ehRelatorio
      ? legendas["relatorio"]
      : ehAbertura
      ? legendas[`abertura|${periodo}`]
      : ehMundial
      ? legendas["mundial"]
      : ehTotal
      ? legendas["total"]
      : ehPontos
      ? legendas[`pontos|${periodo}`]
      : ehInternacional
      ? legendas[`${jogo}|internacional`]
      : ehVitorias
      ? legendas[`${jogo}|${modelo}`]
      : ehAnimacao
      ? legendas[`${chaveAnimacao}|animacao`]
      : ehAnimacaoIntl
      ? legendas[`${chaveIntl}|animacao`]
      : ehCapa
      ? legendas[`${jogo}|capa`]
      : ehJogador
        ? legendaJogador
        : legendas[`${jogoEscolhido}|${periodo}|${modelo}`]) ?? "";
  const coletas = useColetas();
  const todosIds = JOGOS.map((x) => x.id);
  const marca = (jogos: JogoId[]) => estadoCartoes(coletas.ultima, coletas.cartoes, jogos);
  // Modelos desenhados no navegador já usam a última coleta; os sem jogo juntam todos os jogos.
  const marcaModelo = (m: ModeloCartao) =>
    MODELOS_DE_JOGADOR.includes(m) || m === "animacao" || m === "animacao-internacional"
      ? marca(todosIds) && "em-dia"
      : m === "relatorio" || m === "abertura" || m === "mundial" || m === "total" || m === "pontos" || (todos && ehModeloGeral(m))
        ? marca(todosIds)
        : marca([jogo]);
  const marcaPeriodo = () => (ehPontos || ehAbertura || todos ? marca(todosIds) : marca([jogo]));
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(legenda);
      setCopiado("ok");
    } catch {
      setCopiado("erro");
    }
  };

  return (
    <ProvedorVersao versao={coletas.conferido ? (coletas.cartoes?.geradoEm ?? "") : null}>
      <PilulaColeta
        jogo={semJogo || todos ? null : jogo}
        ultima={coletas.ultima}
        cartoes={coletas.cartoes}
        conferido={coletas.conferido}
        geradoNaHora={ehJogador || ehAnimacao || ehAnimacaoIntl}
      />
      <BarraColeta jogo={semJogo || todos ? null : jogo} ultima={coletas.ultima} cartoes={coletas.cartoes} />
      <div className="estudio">
      <div className="controles">
        {semJogo ? null : (
          <Opcoes
            legenda="Jogo"
            opcoes={[
              ...JOGOS.filter((x) => !ehVitorias || JOGOS_VITORIAS.includes(x.id)).map((x) => ({ id: x.id as JogoEscolhido, rotulo: x.sigla, icone: x.id })),
              ...(ehModeloGeral(modelo) ? [{ id: JOGO_TODOS as JogoEscolhido, rotulo: "Todos os jogos" }] : []),
            ]}
            valor={jogoEscolhido}
            aoMudar={(v) => atualizar({ jogo: v })}
            marcador={(v) => (ehJogador || ehAnimacao || ehAnimacaoIntl ? marca(todosIds) && "em-dia" : marca(v === JOGO_TODOS ? todosIds : [v]))}
          />
        )}
        {ehCarta || ehCapa || (semJogo && !ehPontos && !ehAbertura) || ehInternacional || ehVitorias ? null : (
          <Opcoes
            legenda="Período"
            opcoes={PERIODOS.map((x) => ({ id: x.id, rotulo: x.rotulo }))}
            valor={periodo}
            aoMudar={(v) => atualizar({ periodo: v })}
            marcador={() => (ehJogador || ehAnimacao || ehAnimacaoIntl ? marca(todosIds) && "em-dia" : marcaPeriodo())}
          />
        )}
        <Opcoes legenda="Modelo" opcoes={MODELOS} valor={modelo} aoMudar={(v) => atualizar({ modelo: v })} marcador={marcaModelo} />
        {ehJogador && jogadores[jogo].length ? (
          <label className="campo">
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
        <div className="legenda">
          <p style={{ whiteSpace: "pre-line" }}>{legenda}</p>
          <button className="btn" type="button" onClick={copiar}>
            {copiado === "ok" ? "Legenda copiada" : copiado === "erro" ? "Não foi possível copiar" : "Copiar legenda"}
          </button>
        </div>
      </div>
      {ehAnimacao ? (
        <div className="animacao-coluna">
          {/* WC3: ranking por raça logo acima da prévia, para ficar à vista. */}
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
          <GeradorGif key={chaveAnimacao} dados={animacoes[chaveAnimacao]} />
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
          <GeradorGif key={chaveIntl} dados={animacoes[chaveIntl]} />
        </div>
      ) : ehInternacional ? (
        <div className="previas">
          {FORMATOS.map((f) => (
            <Previa
              key={`internacional-${jogo}-${f.id}`}
              src={urlInternacional(jogo, f.id)}
              largura={f.largura}
              altura={f.altura}
              rotulo={f.rotulo}
              medida={f.medida}
              arquivo={`topbr-${jogo}-top15-internacional-${f.id}.png`}
              classe={f.id}
            />
          ))}
        </div>
      ) : ehVitorias ? (
        <div className="previas">
          {FORMATOS.map((f) => (
            <Previa
              key={`${modelo}-${jogo}-${f.id}`}
              src={modelo === "partidas" ? urlPartidas(jogo, f.id) : urlVitorias(jogo, f.id)}
              largura={f.largura}
              altura={f.altura}
              rotulo={f.rotulo}
              medida={f.medida}
              arquivo={`topbr-${jogo}-${modelo === "partidas" ? "quem-mais-joga" : "quem-mais-vence"}-${f.id}.png`}
              classe={f.id}
            />
          ))}
        </div>
      ) : ehPontos ? (
        <div className="previas">
          {FORMATOS.map((f) => (
            <Previa
              key={`pontos-${periodo}-${f.id}`}
              src={urlPontos(periodo, f.id)}
              largura={f.largura}
              altura={f.altura}
              rotulo={f.rotulo}
              medida={f.medida}
              arquivo={`topbr-ganhos-e-perdas-${periodo}-${f.id}.png`}
              classe={f.id}
            />
          ))}
        </div>
      ) : ehRelatorio ? (
        <div className="previas">
          {FORMATOS.map((f) => (
            <Previa
              key={`relatorio-${f.id}`}
              src={urlRelatorio(f.id)}
              largura={f.largura}
              altura={f.altura}
              rotulo={f.rotulo}
              medida={f.medida}
              arquivo={`topbr-relatorio-do-dia-${f.id}.png`}
              classe={f.id}
            />
          ))}
        </div>
      ) : ehMundial ? (
        <div className="previas">
          {FORMATOS.map((f) => (
            <Previa
              key={`mundial-${f.id}`}
              src={urlMundial(f.id)}
              largura={f.largura}
              altura={f.altura}
              rotulo={f.rotulo}
              medida={f.medida}
              arquivo={`topbr-brasil-no-mundial-${f.id}.png`}
              classe={f.id}
            />
          ))}
        </div>
      ) : ehTotal ? (
        <div className="previas">
          {FORMATOS.map((f) => (
            <Previa
              key={`total-${f.id}`}
              src={urlTotal(f.id)}
              largura={f.largura}
              altura={f.altura}
              rotulo={f.rotulo}
              medida={f.medida}
              arquivo={`topbr-brasileiros-nas-rankeds-${f.id}.png`}
              classe={f.id}
            />
          ))}
        </div>
      ) : ehAbertura ? (
        <div className="previas">
          {FORMATOS_ABERTURA.map((f) => (
            <Previa
              key={`abertura-${periodo}-${f.id}`}
              src={urlAbertura(periodo, f.id)}
              largura={f.largura}
              altura={f.altura}
              rotulo={f.rotulo}
              medida={f.medida}
              arquivo={`topbr-abertura-${{ "24h": "dia", "7d": "semana", "30d": "mes" }[periodo]}-${f.id}.png`}
              classe={f.id}
            />
          ))}
        </div>
      ) : ehCapa ? (
        <div className="previas">
          {FORMATOS_CAPA.map((f) => (
            <Previa
              key={`capa-${jogo}-${f.id}`}
              src={urlCapa(jogo, f.id)}
              largura={f.largura}
              altura={f.altura}
              rotulo={f.rotulo}
              medida={f.medida}
              arquivo={`topbr-${jogo}-capa-semana-${f.id}.png`}
              classe={f.id}
            />
          ))}
        </div>
      ) : ehJogador && (foraDoTop || jogadores[jogo].length === 0) ? (
        <div className="previas">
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
      ) : (
        <div className="previas">
          {FORMATOS.map((f) => {
            const src = urlCartao(jogoEscolhido, periodo, modelo, f.id);
            return (
              <Previa
                key={src}
                src={src}
                largura={f.largura}
                altura={f.altura}
                rotulo={f.rotulo}
                medida={f.medida}
                arquivo={`topbr-${jogoEscolhido}-${periodo}-${modelo}-${f.id}.png`}
                classe={f.id}
              />
            );
          })}
        </div>
      )}
      </div>
    </ProvedorVersao>
  );
}
