"use client";

import { SEM_PARTIDAS } from "./StatusPilula";
import { useEffect, useRef, useState } from "react";
import { HORAS_ENTRE_COLETAS, TEXTO_RITMO, inicioDoHorario } from "@/lib/agenda-coleta";
import { diaMesHora } from "@/lib/formato";
import { JOGOS } from "@/lib/jogos";
import { REPO } from "@/lib/marca";
import {
  CADENCIA_MIN,
  ETAPAS,
  NOME_COLETA,
  calcularProgresso,
  emQuanto,
  estadoDaIdade,
  estadoDaSituacao,
  haQuanto,
  reguaDoDia,
  temposDasEtapas,
  type EstadoVisual,
  type TempoEtapa,
  jogosAtrasados,
  proximaColeta,
  type Execucao,
  type Job,
} from "@/lib/progresso-coleta";
import type { JogoId } from "@/lib/tipos";
import { IconeEstado, estadoCartoes, maisRecente, type Coleta } from "./PilulaColeta";

const API = `https://api.github.com/repos/${REPO}/actions`;
/** Intervalo mínimo entre consultas ao GitHub com algo rodando e parado. */
const ATIVO_MS = 20_000;
const PARADO_MS = 120_000;
/** Consultas sem login guardadas para outras abas e para não esbarrar no limite de 60 por hora. */
const RESERVA = 6;

const fmtHora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "America/Sao_Paulo" });
const hora = (t: number) => fmtHora.format(new Date(t));

/** "52 s", "2 min 05 s". */
function duracao(s: number): string {
  const v = Math.max(0, Math.round(s));
  return v < 60 ? `${v} s` : `${Math.floor(v / 60)} min ${String(v % 60).padStart(2, "0")} s`;
}

/** Tempo da etapa × média recente (ideia 7). Mais de 1,5 × a média fica em amarelo. */
function TextoTempo({ t }: { t: TempoEtapa | undefined }) {
  if (!t) return null;
  const media = t.mediaS !== null ? `${t.mediaReal ? "média" : "típico"} ${duracao(t.mediaS)}` : null;
  const lento = t.s !== null && t.mediaS !== null && t.s > t.mediaS * 1.5;
  const valor =
    t.s === null
      ? null
      : t.tipo === "falhou"
        ? `falhou em ${duracao(t.s)}`
        : t.tipo === "andamento"
          ? `${duracao(t.s)} até agora`
          : `levou ${duracao(t.s)}`;
  if (!valor && !media) return null;
  return (
    <span className={`bc-tempo${lento && t.tipo !== "falhou" ? " lento" : ""}`}>
      {valor ? <b>{valor}</b> : null}
      {valor && media ? " · " : null}
      {media}
    </span>
  );
}

/** Régua do dia (ideia 10): horários de coleta das últimas 18 h e das próximas 6 h, com quantos jogos entraram em cada um. */
function ReguaDia({ historico, jogos, agora, tentativa }: { historico: Record<string, string[]>; jogos: JogoId[]; agora: number; tentativa: number | null }) {
  const r = reguaDoDia(historico, jogos, agora, HORAS_ENTRE_COLETAS);
  const pos = (t: number) => `${(((t - r.inicio) / (r.fim - r.inicio)) * 100).toFixed(2)}%`;
  const est: Record<string, EstadoVisual> = { completa: "em-dia", parcial: "atrasado", vazia: "falhou", agora: "atualizando", prevista: "neutro" };
  return (
    <div className="bc-regua" aria-label={`Coletas das últimas 18 horas e das próximas 6 (horário de Brasília)`}>
      <div className="bc-regua-trilho">
        <span className="bc-regua-passado" style={{ width: pos(agora) }} />
        {r.marcos.map((m) => (
          <span
            key={m.inicio}
            className={`bc-marco ${est[m.tipo]}${m.tipo === "prevista" ? " prevista" : ""}`}
            style={{ left: pos(m.inicio) }}
            title={
              m.tipo === "prevista"
                ? `${hora(m.inicio)}: coleta prevista`
                : `${hora(m.inicio)}: ${m.coletados} de ${m.total} jogos coletados`
            }
          >
            <i aria-hidden="true" />
            <b>{hora(m.inicio).slice(0, 2)}h</b>
            {m.tipo === "parcial" ? <small>{m.coletados} de {m.total}</small> : null}
          </span>
        ))}
        {tentativa !== null && tentativa > agora && tentativa < r.fim ? (
          <span className="bc-tentativa" style={{ left: pos(tentativa) }} title={`${hora(tentativa)}: nova tentativa dos jogos que ficaram de fora`} />
        ) : null}
        <span className="bc-agora" style={{ left: pos(agora) }}>
          <small>agora {hora(agora)}</small>
        </span>
      </div>
      <p className="bc-regua-legenda">
        <span><IconeEstado estado="em-dia" /> todos os jogos</span>
        <span><IconeEstado estado="atrasado" /> parte dos jogos</span>
        <span><IconeEstado estado="falhou" /> nenhum</span>
        {tentativa !== null ? <span><i className="bc-tentativa-ic" aria-hidden="true" /> nova tentativa</span> : null}
      </p>
    </div>
  );
}

/** Movimento por jogo (ideia 16): horário da última coleta de cada jogo e quanto o ranking mexeu nela. */
function MovimentoJogos({ ultima, jogos, escolhido, agora }: { ultima: Coleta | null; jogos: JogoId[]; escolhido: JogoId | null; agora: number }) {
  if (!ultima?.movimento) return null;
  const maisNova = maisRecente(ultima, jogos)?.getTime() ?? 0;
  return (
    <ul className="bc-jogos" aria-label="O que mudou na última coleta de cada jogo">
      {jogos.map((j) => {
        const t = ultima.jogos[j];
        const m = ultima.movimento?.[j];
        const d = t ? new Date(t) : null;
        // Ficou de fora: a coleta do jogo é de um horário de coleta anterior ao da mais nova.
        const est: EstadoVisual = !d ? "neutro" : inicioDoHorario(d.getTime()) < inicioDoHorario(maisNova) ? "atrasado" : estadoDaIdade(agora - d.getTime(), HORAS_ENTRE_COLETAS);
        return (
          <li key={j} className={`${est}${escolhido === j ? " escolhido" : ""}`}>
            <span className="bc-jogo-cab">
              <IconeEstado estado={est} />
              <b>{JOGOS.find((x) => x.id === j)?.sigla ?? j}</b>
              <span className="bc-jogo-hora" title={d ? `${diaMesHora(d)} · ${haQuanto(agora - d.getTime())}` : undefined}>
                {d ? diaMesHora(d).slice(-5) : "—"}
              </span>
            </span>
            {m && (!m.jogaram || SEM_PARTIDAS.has(j)) && !m.subiram && !m.cairam && !m.novos ? (
              <span className="bc-jogo-mov" title={`Desde a coleta de ${diaMesHora(new Date(m.anterior))}`}><span>sem partidas novas</span></span>
            ) : m ? (
              <span className="bc-jogo-mov" title={`Desde a coleta de ${diaMesHora(new Date(m.anterior))}`}>
                {SEM_PARTIDAS.has(j) ? (
                  <span className="bc-sem-partidas" title="A ladder da CBSC2 não traz vitórias e derrotas">partidas: a CBSC2 não informa</span>
                ) : (
                  <span>{m.jogaram} jogaram</span>
                )}
                <span className="sobe">▲ {m.subiram}</span>
                <span className="cai">▼ {m.cairam}</span>
                {m.novos ? <span className="novo" title="Entraram no top 100 brasileiro">★ {m.novos} no top 100</span> : null}
              </span>
            ) : (
              <span className="bc-jogo-mov"><span>sem coleta anterior para comparar</span></span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

type Limite = { restantes: number; zeraEm: number };

async function buscarGithub<T>(caminho: string, limite: { atual: Limite | null }): Promise<T | null> {
  try {
    // "no-cache": o navegador revalida com ETag; uma resposta 304 chega aqui como a guardada.
    const r = await fetch(`${API}/${caminho}`, { cache: "no-cache", headers: { Accept: "application/vnd.github+json" } });
    const rest = Number(r.headers.get("x-ratelimit-remaining"));
    const zera = Number(r.headers.get("x-ratelimit-reset"));
    if (Number.isFinite(rest) && Number.isFinite(zera) && r.headers.has("x-ratelimit-remaining")) limite.atual = { restantes: rest, zeraEm: zera * 1000 };
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/**
 * Acompanha as execuções dos workflows de coleta e de publicação pela API pública do GitHub.
 * O ritmo se ajusta ao limite de consultas sem login: com algo rodando, a cada 20 s; parado, a cada 2 min;
 * e nunca mais rápido do que as consultas restantes permitem até o limite zerar. Para com a aba escondida.
 */
function useAcoes() {
  const [execucoes, setExecucoes] = useState<Execucao[] | null>(null);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [semAcesso, setSemAcesso] = useState(false);
  const limite = useRef<{ atual: Limite | null }>({ atual: null });

  useEffect(() => {
    let vivo = true;
    let timer = 0;
    let ativo = false;
    const conferir = async () => {
      window.clearTimeout(timer);
      if (document.visibilityState !== "visible") return;
      const lim = limite.current.atual;
      if (lim && lim.restantes <= RESERVA && Date.now() < lim.zeraEm) {
        setSemAcesso(true);
        timer = window.setTimeout(conferir, lim.zeraEm - Date.now() + 2_000);
        return;
      }
      const lista = await buscarGithub<{ workflow_runs: Execucao[] }>("runs?per_page=30&exclude_pull_requests=true", limite.current);
      if (!vivo) return;
      const runs = lista?.workflow_runs?.filter((r) => r.event !== "pull_request") ?? null;
      let js: Job[] | null = null;
      const emAndamento = runs?.find((r) => r.status !== "completed");
      if (emAndamento) {
        const j = await buscarGithub<{ jobs: Job[] }>(`runs/${emAndamento.id}/jobs?per_page=20`, limite.current);
        if (!vivo) return;
        js = j?.jobs ?? null;
      }
      if (runs) {
        setExecucoes(runs);
        setJobs(js);
        setSemAcesso(false);
      } else {
        setSemAcesso(true);
      }
      ativo = !!emAndamento;
      const porConsulta = emAndamento ? 2 : 1;
      const l = limite.current.atual;
      // Divide as consultas que sobram pelo tempo até o limite zerar.
      const ritmo = l ? ((l.zeraEm - Date.now()) / Math.max(1, l.restantes - RESERVA)) * porConsulta : 0;
      timer = window.setTimeout(conferir, Math.max(ativo ? ATIVO_MS : PARADO_MS, ritmo));
    };
    conferir();
    const aoVoltar = () => document.visibilityState === "visible" && conferir();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      vivo = false;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, []);
  return { execucoes: semAcesso ? null : execucoes, jobs, semAcesso };
}

/** Relógio que anda a cada segundo (contagens regressivas e preenchimento da barra). */
function useAgora(passoMs = 1000) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), passoMs);
    return () => window.clearInterval(id);
  }, [passoMs]);
  return agora;
}

/**
 * Barra do estúdio: o ciclo coleta → páginas no ar → cartões novos, ao vivo pelo GitHub Actions quando
 * possível, e a contagem regressiva até a próxima coleta (sincronizada: todos os jogos juntos; estimada).
 */
export function BarraColeta({ jogo, ultima, cartoes }: { jogo: JogoId | null; ultima: Coleta | null; cartoes: Coleta | null }) {
  const { execucoes, jobs, semAcesso } = useAcoes();
  // Em dia normal o painel fica compacto (uma faixa) e "Detalhes" abre o resto; se algo atrasa ou falha, abre sozinho.
  const [detalhes, setDetalhes] = useState(false);
  const agora = useAgora();
  const jogos = JOGOS.map((j) => j.id);
  const estado = ultima?.estado ?? {};
  const publicada = maisRecente(ultima, jogos)?.getTime() ?? null;
  const p = calcularProgresso({
    agora,
    execucoes,
    jobs,
    publicada,
    cartoesEmDia: estadoCartoes(ultima, cartoes, jogos) === null ? null : estadoCartoes(ultima, cartoes, jogos) === "em-dia",
    estado,
    jogos,
  });

  const ultimaColeta = execucoes?.find((r) => r.name === NOME_COLETA);
  const ancora = ultimaColeta ? new Date(ultimaColeta.created_at).getTime() : null;
  const proximaChamada = ancora !== null ? ancora + Math.ceil((agora - ancora) / (CADENCIA_MIN * 60_000)) * CADENCIA_MIN * 60_000 : null;
  // A última coleta vista no GitHub (rodando ou concluída) que ainda não chegou ao ultima.json do site.
  const recente =
    ultimaColeta && ultimaColeta.conclusion !== "failure" && ultimaColeta.conclusion !== "cancelled"
      ? new Date(ultimaColeta.run_started_at ?? ultimaColeta.created_at).getTime()
      : null;
  const coletandoAgora = ultimaColeta?.status !== undefined && ultimaColeta.status !== "completed";
  const prox = proximaColeta(estado, jogos, agora, ancora, recente);
  // Jogo que falhou no horário atual: as próximas chamadas do mesmo horário tentam de novo só ele.
  const atrasados = coletandoAgora ? [] : jogosAtrasados(estado, jogos, agora, recente);
  const siglas = (ids: JogoId[]) => ids.map((id) => JOGOS.find((j) => j.id === id)?.sigla ?? id).join(", ");

  const tempos = temposDasEtapas(execucoes, agora, ultima?.geradoEm ? new Date(ultima.geradoEm).getTime() : null);
  const idxAtual = p.etapa ? ETAPAS.findIndex((x) => x.id === p.etapa) : ETAPAS.length;
  // Com as execuções do GitHub em mãos, o rodapé não fica em "Conferindo" (antes dependia de p.aoVivo,
  // que é falso no estado "aguardando os cartões novos", e a frase ficava parada).
  const fonte = p.aoVivo || execucoes
    ? "Etapa ao vivo pelo GitHub Actions · tempo restante e próximas coletas são estimativas"
    : semAcesso
      ? "Sem acesso ao GitHub agora (limite de consultas): etapas pela publicação do site, horários estimados"
      : "Conferindo o GitHub…";

  const compacto = p.situacao === "aguardando" && !detalhes;
  return (
    <section className={`barra-coleta ${p.situacao}${compacto ? " bc-compacta" : ""}`} aria-label="Andamento da coleta">
      <div className="bc-topo">
        <span className="bc-titulo" role="status" aria-live="polite">
          <IconeEstado estado={estadoDaSituacao(p.situacao)} />
          {p.titulo}
          {p.situacao === "andamento" && p.faltaS !== null ? <small> · faltam uns {emQuanto(p.faltaS)}</small> : null}
        </span>
        <span className="bc-acoes">
          {compacto && prox ? <span className="bc-prox-curta">Próxima coleta {coletandoAgora ? "agora" : `às ${hora(prox.prevista)}`}</span> : null}
          {p.link ? (
            <a className="bc-link" href={p.link} target="_blank" rel="noreferrer">
              Ver no GitHub
            </a>
          ) : null}
          {p.situacao === "aguardando" ? (
            <button type="button" className="btn bc-detalhes" aria-expanded={detalhes} onClick={() => setDetalhes((d) => !d)}>
              {detalhes ? "Menos ▴" : "Detalhes ▾"}
            </button>
          ) : null}
        </span>
      </div>

      <ol className="bc-trilho">
        {ETAPAS.map((et, i) => {
          const pulada = et.id === "coleta" && p.semColeta;
          const st = pulada ? "pulada" : i < idxAtual ? "feita" : i === idxAtual ? p.situacao : "futura";
          const enche = st === "feita" ? 1 : st === "andamento" ? p.fracao : st === "falhou" || st === "atrasado" ? 1 : 0;
          return (
            <li key={et.id} className={`bc-etapa ${st}`}>
              <span className="bc-faixa">
                <span className="bc-enche" style={{ width: `${Math.round(enche * 100)}%` }} />
              </span>
              <span className="bc-rotulo">
                {st === "feita" ? "✓ " : null}
                {et.rotulo}
                {pulada ? " · sem coleta" : null}
              </span>
              {pulada ? null : <TextoTempo t={tempos?.[et.id]} />}
            </li>
          );
        })}
      </ol>

      {compacto ? null : (
      <>
      <p className="bc-detalhe">
        {p.passoReal ? <b>{p.passoReal}. </b> : null}
        {p.situacao === "aguardando"
          ? proximaChamada
            ? `Todos os jogos são coletados juntos, ${TEXTO_RITMO}, e publicados de uma vez. A chamada de ${CADENCIA_MIN} em ${CADENCIA_MIN} min (próxima às ${hora(proximaChamada)}) só coleta no início de cada horário ou para repetir um jogo que falhou.`
            : `Todos os jogos são coletados juntos, ${TEXTO_RITMO}, e publicados de uma vez.`
          : p.etapa === "cartoes" && p.situacao === "andamento"
            ? "As prévias abaixo atualizam sozinhas quando os cartões novos entrarem no ar."
            : null}
      </p>

      {ultima?.historico ? <ReguaDia historico={ultima.historico} jogos={jogos} agora={agora} tentativa={atrasados.length ? proximaChamada : null} /> : null}
      <MovimentoJogos ultima={ultima} jogos={jogos} escolhido={jogo} agora={agora} />

      {prox || atrasados.length ? (
        <ul className="bc-proximas" aria-label="Próxima coleta, de todos os jogos juntos (estimativa)">
          <li className="bc-proximas-rotulo" aria-hidden="true">Próxima coleta</li>
          {prox ? (
            <li className="escolhido">
              <b>Todos os jogos</b>
              <span>
                {coletandoAgora
                  ? "coletando agora"
                  : prox.prevista - agora <= 60_000
                    ? "agora"
                    : `${hora(prox.prevista)} · em ${emQuanto((prox.prevista - agora) / 1000)}`}
              </span>
            </li>
          ) : null}
          {atrasados.length ? (
            <li className={`bc-atrasado${jogo && atrasados.includes(jogo) ? " escolhido" : ""}`} title="Sem a coleta deste horário (falhou ou ainda não entrou): a próxima chamada coleta só este jogo">
              <b>{siglas(atrasados)}</b>
              <span>fora da coleta deste horário · entra {proximaChamada ? `às ${hora(proximaChamada)}` : "na próxima chamada"}</span>
            </li>
          ) : null}
        </ul>
      ) : null}
      </>
      )}
      <p className="bc-fonte">{fonte}</p>
    </section>
  );
}
