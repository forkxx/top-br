"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CARTA,
  FORMATOS,
  FORMATOS_ABERTURA,
  FORMATOS_CAPA,
  FORMATOS_JOGADOR,
  JOGO_TODOS,
  MODELOS,
  MODELOS_DE_JOGADOR,
  ehModelo,
  ehModeloGeral,
  urlAbertura,
  urlCapa,
  urlCarta,
  urlCartao,
  urlCartaoJogador,
  type ModeloCartao,
} from "@/lib/cartoes-config";
import { JOGOS, PERIODOS, PERIODO_PADRAO, ehJogoId, ehPeriodo } from "@/lib/jogos";
import { API_FILA_PEDIDOS, URL_FILA_PEDIDOS, urlPedirCartao } from "@/lib/marca";
import type { JogoId, Periodo } from "@/lib/tipos";
import { IconeJogo } from "./IconeJogo";
import { GeradorGif } from "./GeradorGif";
import type { DadosAnimacao } from "@/lib/animacao";

type JogadorCartao = { slug: string; nick: string; posicao: number };
/** Jogo escolhido no estúdio: um jogo, ou "todos" (só nos modelos gerais: quem subiu e quem caiu). */
type JogoEscolhido = JogoId | typeof JOGO_TODOS;

function Opcoes<T extends string>({
  legenda,
  opcoes,
  valor,
  aoMudar,
}: {
  legenda: string;
  opcoes: { id: T; rotulo: string; icone?: JogoId }[];
  valor: T;
  aoMudar: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend>{legenda}</legend>
      <div className="opcoes">
        {opcoes.map((o) => (
          <button key={o.id} type="button" aria-pressed={o.id === valor} onClick={() => aoMudar(o.id)}>
            {o.icone ? <IconeJogo id={o.icone} /> : null}
            {o.rotulo}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Prévia de um cartão, com esqueleto enquanto o PNG carrega. */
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
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // A imagem pode ter carregado antes de o React assumir a página.
    if (img.current?.complete && img.current.naturalWidth > 0) setPronto(true);
  }, [src]);
  return (
    <div className={`previa ${classe}`}>
      <div className={`previa-moldura${pronto ? " pronta" : ""}`} style={{ aspectRatio: `${largura} / ${altura}` }}>
        {pronto ? null : <span className="esq previa-esq" aria-hidden="true" />}
        {/* eslint-disable-next-line @next/next/no-img-element -- a imagem já é o PNG final */}
        <img ref={img} src={src} width={largura} height={altura} alt={`Prévia do cartão ${rotulo}`} onLoad={() => setPronto(true)} />
      </div>
      <p>
        <b>{rotulo}</b> · {medida}
      </p>
      <a className="btn" href={src} download={arquivo}>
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
  const m = busca.get("modelo") ?? "";
  const jg = busca.get("jogador") ?? "";
  const jogoInicial: JogoId = ehJogoId(j) ? j : JOGOS[0].id;
  const [jogoEscolhido, setJogo] = useState<JogoEscolhido>(j === JOGO_TODOS && ehModeloGeral(m) ? JOGO_TODOS : jogoInicial);
  const todos = jogoEscolhido === JOGO_TODOS;
  // Para o que depende de um jogo só (lista de jogadores, capa, carta), "todos" vale como o primeiro jogo.
  const jogo: JogoId = todos ? JOGOS[0].id : (jogoEscolhido as JogoId);
  const [periodo, setPeriodo] = useState<Periodo>(ehPeriodo(p) ? p : PERIODO_PADRAO);
  const [modelo, setModelo] = useState<ModeloCartao>(ehModelo(m) ? m : "top10");
  const [jogador, setJogador] = useState<string>(
    jogadores[jogoInicial].some((x) => x.slug === jg) ? jg : jogadores[jogoInicial][0]?.slug ?? "",
  );
  // Jogador pedido pela URL (vindo do perfil) que ainda não tem cartão gerado.
  const [pedido, setPedido] = useState<string>(
    MODELOS_DE_JOGADOR.includes(m as ModeloCartao) && /^[a-z0-9-]+$/.test(jg) && !jogadores[jogoInicial].some((x) => x.slug === jg) ? jg : "",
  );
  const [copiado, setCopiado] = useState<"" | "ok" | "erro">("");
  const [naFila, setNaFila] = useState<number | null>(null);
  useEffect(() => {
    // Contagem pública dos pedidos abertos (API do GitHub sem token); se falhar, só não mostra.
    fetch(API_FILA_PEDIDOS)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setNaFila(typeof d?.total_count === "number" ? d.total_count : null))
      .catch(() => setNaFila(null));
  }, []);

  const atualizar = (novo: { jogo?: JogoEscolhido; periodo?: Periodo; modelo?: ModeloCartao; jogador?: string }) => {
    const estado = { jogo: jogoEscolhido, periodo, modelo, jogador, ...novo };
    // "Todos os jogos" só existe em quem subiu e quem caiu; nos outros modelos volta para o primeiro jogo.
    if (estado.jogo === JOGO_TODOS && !ehModeloGeral(estado.modelo)) estado.jogo = JOGOS[0].id;
    // Ao trocar de jogo, mantém o jogador se ele também estiver no novo ranking.
    if (novo.jogo && estado.jogo !== JOGO_TODOS && !jogadores[estado.jogo].some((x) => x.slug === estado.jogador)) {
      estado.jogador = jogadores[estado.jogo][0]?.slug ?? "";
    }
    setJogo(estado.jogo);
    setPeriodo(estado.periodo);
    setModelo(estado.modelo);
    setJogador(estado.jogador);
    setCopiado("");
    if (novo.jogo || novo.jogador) setPedido("");
    const extra = MODELOS_DE_JOGADOR.includes(estado.modelo) ? `&jogador=${estado.jogador}` : "";
    window.history.replaceState(null, "", `?jogo=${estado.jogo}&periodo=${estado.periodo}&modelo=${estado.modelo}${extra}`);
  };

  const ehJogador = MODELOS_DE_JOGADOR.includes(modelo);
  const ehCarta = modelo === "carta";
  const ehCapa = modelo === "capa";
  const ehAbertura = modelo === "abertura";
  const ehAnimacao = modelo === "animacao";
  const legenda =
    (ehAbertura
      ? legendas["abertura"]
      : ehAnimacao
      ? legendas[`${jogo}|${periodo}|animacao`]
      : ehCapa
      ? legendas[`${jogo}|capa`]
      : ehCarta
      ? legendas[`${jogo}|carta|${jogador}`]
      : ehJogador
        ? legendas[`${jogo}|${periodo}|jogador|${jogador}`]
        : legendas[`${jogoEscolhido}|${periodo}|${modelo}`]) ?? "";
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(legenda);
      setCopiado("ok");
    } catch {
      setCopiado("erro");
    }
  };

  return (
    <div className="estudio">
      <div className="controles">
        {ehAbertura ? null : (
          <Opcoes
            legenda="Jogo"
            opcoes={[
              ...JOGOS.map((x) => ({ id: x.id as JogoEscolhido, rotulo: x.sigla, icone: x.id })),
              ...(ehModeloGeral(modelo) ? [{ id: JOGO_TODOS as JogoEscolhido, rotulo: "Todos os jogos" }] : []),
            ]}
            valor={jogoEscolhido}
            aoMudar={(v) => atualizar({ jogo: v })}
          />
        )}
        {ehCarta || ehCapa || ehAbertura ? null : (
          <Opcoes
            legenda="Período"
            opcoes={PERIODOS.map((x) => ({ id: x.id, rotulo: x.rotulo }))}
            valor={periodo}
            aoMudar={(v) => atualizar({ periodo: v })}
          />
        )}
        <Opcoes legenda="Modelo" opcoes={MODELOS} valor={modelo} aoMudar={(v) => atualizar({ modelo: v })} />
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
            {!pedido ? (
              <a className="pedir" href={urlPedirCartao(jogo)} target="_blank" rel="noopener noreferrer">
                Não achou o seu? Pedir cartão{naFila ? ` (${naFila} na fila)` : ""}
              </a>
            ) : null}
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
        <GeradorGif key={`${jogo}-${periodo}`} dados={animacoes[`${jogo}|${periodo}`]} />
      ) : ehAbertura ? (
        <div className="previas">
          {FORMATOS_ABERTURA.map((f) => (
            <Previa
              key={`abertura-${f.id}`}
              src={urlAbertura(f.id)}
              largura={f.largura}
              altura={f.altura}
              rotulo={f.rotulo}
              medida={f.medida}
              arquivo={`topbr-abertura-semana-${f.id}.png`}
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
      ) : ehJogador && (pedido || jogadores[jogo].length === 0) ? (
        <div className="previas">
          <div className="pedido-cartao">
            <p className="meta">
              {pedido
                ? "O cartão deste jogador ainda não foi gerado. Peça pelo botão: quando o pedido for aprovado, ele fica pronto em uns 5 minutos."
                : "Ainda não há cartão de jogador neste jogo. Peça o seu: quando o pedido for aprovado, ele fica pronto em uns 5 minutos."}
            </p>
            <div className="acoes">
              <a className="btn forte" href={urlPedirCartao(jogo, pedido || undefined)} target="_blank" rel="noopener noreferrer">
                {pedido ? "Pedir este cartão" : "Pedir meu cartão"}
              </a>
              {naFila ? (
                <a className="btn" href={URL_FILA_PEDIDOS} target="_blank" rel="noopener noreferrer">
                  {naFila === 1 ? "1 pedido na fila" : `${naFila} pedidos na fila`}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : ehCarta ? (
        <div className="previas so-feed carta">
          <Previa
            key={`carta-${jogo}-${jogador}`}
            src={urlCarta(jogo, jogador)}
            largura={CARTA.largura}
            altura={CARTA.altura}
            rotulo="Carta do jogador 4:5"
            medida={`${CARTA.largura}×${CARTA.altura}`}
            arquivo={`topbr-carta-${jogo}-${jogador}.png`}
            classe="feed"
          />
        </div>
      ) : ehJogador ? (
        <div className="previas jogador">
          {[...FORMATOS_JOGADOR].reverse().map((f) => {
            const fmt = f.id === "stories" ? "stories" : "feed";
            return (
              <Previa
                key={`${jogo}-${periodo}-${jogador}-${fmt}`}
                src={urlCartaoJogador(jogo, periodo, jogador, fmt)}
                largura={f.largura}
                altura={f.altura}
                rotulo={`Destaque do jogador ${fmt === "stories" ? "9:16" : "1:1"}`}
                medida={f.medida}
                arquivo={`topbr-${jogo}-${periodo}-${jogador}${fmt === "stories" ? "-stories" : ""}.png`}
                classe={fmt}
              />
            );
          })}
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
  );
}
