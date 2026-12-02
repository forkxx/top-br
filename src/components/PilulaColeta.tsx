"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { HORAS_ENTRE_COLETAS, inicioDoHorario } from "@/lib/agenda-coleta";
import { JOGOS } from "@/lib/jogos";
import { diaMesHora } from "@/lib/formato";
import { ICONE_ESTADO, NOME_ESTADO, estadoDaIdade, haQuanto, type EstadoVisual } from "@/lib/progresso-coleta";
import type { MovimentoColeta } from "@/lib/ranking";
import type { JogoId } from "@/lib/tipos";

export type Coleta = {
  geradoEm: string;
  jogos: Record<string, string | null>;
  /** Último sucesso e duração da coleta de cada jogo (desde 02/12/2026; falta em cartoes.json antigos). */
  estado?: Record<string, { ultimoSucesso: string | null; duracaoS: number | null }>;
  /** O que mudou no ranking de cada jogo entre as duas últimas coletas (desde 02/12/2026). */
  movimento?: Record<string, MovimentoColeta | null>;
  /** Horários das coletas guardadas de cada jogo nas últimas 30 h (desde 02/12/2026). */
  historico?: Record<string, string[]>;
};

/** Ícone do estado: o mesmo símbolo e a mesma cor na pílula, na barra e na régua. */
export function IconeEstado({ estado, rotulo }: { estado: EstadoVisual; rotulo?: string }) {
  return (
    <span className={`ic-estado ${estado}`} role="img" aria-label={rotulo ?? NOME_ESTADO[estado]}>
      {ICONE_ESTADO[estado]}
    </span>
  );
}

/** Relógio que anda devagar (idade dos dados). */
export function useRelogio(passoMs = 30_000) {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), passoMs);
    return () => window.clearInterval(id);
  }, [passoMs]);
  return agora;
}

/** Há quanto tempo, com cor que esquenta conforme os dados envelhecem e um medidor de 0 a 3 coletas (ideia 2). */
export function IdadeDados({ desde, agora }: { desde: Date; agora: number }) {
  const idade = agora - desde.getTime();
  const est = estadoDaIdade(idade, HORAS_ENTRE_COLETAS);
  const frac = Math.min(1, idade / (HORAS_ENTRE_COLETAS * 3 * 3_600_000));
  return (
    <span
      className={`idade-dados ${est}`}
      title={`Verde até a próxima coleta (${HORAS_ENTRE_COLETAS} h), amarelo até ${HORAS_ENTRE_COLETAS * 2} h, vermelho depois`}
    >
      <span className="idade-medidor" aria-hidden="true">
        <span style={{ width: `${Math.max(4, Math.round(frac * 100))}%` }} />
      </span>
      {haQuanto(idade)}
    </span>
  );
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** De quanto em quanto tempo a pílula confere de novo (a publicação dos cartões leva uns 5 min). */
const INTERVALO_MS = 60_000;

/** Busca sem cache (nem do navegador nem do GitHub Pages): a pílula precisa do que está no ar agora. */
async function buscar(arquivo: string): Promise<Coleta | null> {
  try {
    const r = await fetch(`${BASE}/cartoes/coleta/${arquivo}?t=${Date.now()}`, { cache: "no-store" });
    return r.ok ? ((await r.json()) as Coleta) : null;
  } catch {
    return null;
  }
}

/** Mais recente entre os jogos pedidos (todos, nos cartões gerais). */
export function maisRecente(c: Coleta | null, jogos: JogoId[]): Date | null {
  if (!c) return null;
  const ts = jogos.map((j) => c.jogos[j]).filter((x): x is string => !!x).map((x) => new Date(x).getTime());
  return ts.length ? new Date(Math.max(...ts)) : null;
}

/** Jogos cuja última coleta é de um horário anterior ao da coleta mais recente (falharam nela). */
export function foraDaColeta(c: Coleta | null, jogos: JogoId[], referencia: Date): { jogo: JogoId; em: Date | null }[] {
  if (!c) return [];
  const inicio = inicioDoHorario(referencia.getTime());
  return jogos
    .map((j) => ({ jogo: j, em: c.jogos[j] ? new Date(c.jogos[j]!) : null }))
    .filter((x) => !x.em || x.em.getTime() < inicio);
}

/** Os cartões no ar estão com a última coleta destes jogos? Atrasado se qualquer um deles estiver. `null` enquanto não dá para saber. */
export function estadoCartoes(ultima: Coleta | null, cartoes: Coleta | null, jogos: JogoId[]): "em-dia" | "atrasado" | null {
  if (!ultima || !cartoes) return null;
  let algum = false;
  for (const j of jogos) {
    const u = ultima.jogos[j];
    if (!u) continue;
    algum = true;
    const c = cartoes.jogos[j];
    if (!c || new Date(c).getTime() < new Date(u).getTime()) return "atrasado";
  }
  return algum ? "em-dia" : null;
}

/** Versão dos PNGs no ar (o `geradoEm` de cartoes.json): vai na URL das prévias para o navegador não mostrar cartão velho do cache. `null` enquanto confere. */
const VersaoCartoes = createContext<string | null>("");
export const useVersaoCartoes = () => useContext(VersaoCartoes);

/** Acompanha ultima.json e cartoes.json enquanto o estúdio está aberto. */
export function useColetas() {
  const [ultima, setUltima] = useState<Coleta | null>(null);
  const [cartoes, setCartoes] = useState<Coleta | null>(null);
  const [conferido, setConferido] = useState(false);
  useEffect(() => {
    let vivo = true;
    const conferir = async () => {
      const [u, c] = await Promise.all([buscar("ultima.json"), buscar("cartoes.json")]);
      if (!vivo) return;
      // Uma falha passageira mantém o que já se sabia. Só troca o objeto dos cartões quando a
      // versão muda, para as prévias não recarregarem à toa.
      setUltima((ant) => u ?? ant);
      setCartoes((ant) => (!c || (ant && ant.geradoEm === c.geradoEm) ? ant : c));
      setConferido(true);
    };
    conferir();
    const id = window.setInterval(conferir, INTERVALO_MS);
    const aoVoltar = () => document.visibilityState === "visible" && conferir();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      vivo = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, []);
  return { ultima, cartoes, conferido };
}

export function ProvedorVersao({ versao, children }: { versao: string | null; children: React.ReactNode }) {
  return <VersaoCartoes.Provider value={versao}>{children}</VersaoCartoes.Provider>;
}

/**
 * Pílula do estúdio: a última coleta do jogo escolhido (com há quanto tempo) e de que coleta são os cartões no ar,
 * em horário de Brasília. Em "Todos os jogos", cada jogo aparece com seu horário: verde se entrou na última
 * coleta, amarelo se ficou com a anterior. `geradoNaHora`: modelos desenhados no navegador (carta, animações),
 * que já usam a última coleta.
 */
export function PilulaColeta({
  jogo,
  ultima,
  cartoes,
  conferido,
  geradoNaHora,
}: {
  jogo: JogoId | null;
  ultima: Coleta | null;
  cartoes: Coleta | null;
  conferido: boolean;
  geradoNaHora: boolean;
}) {
  const agora = useRelogio();
  const jogos = jogo ? [jogo] : JOGOS.map((j) => j.id);
  const sigla = jogo ? JOGOS.find((j) => j.id === jogo)?.sigla : "Todos os jogos";
  const dUltima = maisRecente(ultima, jogos);
  const dCartoes = maisRecente(cartoes, jogos);
  // Coleta sincronizada: todos os jogos têm o mesmo horário. Um jogo que falhou fica com o horário anterior.
  const fora = new Set(!jogo && dUltima ? foraDaColeta(ultima, jogos, dUltima).map((f) => f.jogo) : []);

  if (!conferido) {
    return (
      <div className="pilula-coleta neutro" role="status">
        <IconeEstado estado="neutro" />
        Conferindo a última coleta…
      </div>
    );
  }
  if (!dUltima) {
    return (
      <div className="pilula-coleta neutro" role="status">
        <IconeEstado estado="neutro" />
        Não foi possível conferir a coleta agora.
      </div>
    );
  }

  const atrasado = !geradoNaHora && (!dCartoes || estadoCartoes(ultima, cartoes, jogos) === "atrasado");
  const estado: EstadoVisual = geradoNaHora ? "em-dia" : !dCartoes ? "neutro" : atrasado ? "atualizando" : "em-dia";
  const aviso = geradoNaHora
    ? "Gerado na hora com a última coleta"
    : !dCartoes
      ? "Horário dos cartões indisponível"
      : atrasado
        ? "Cartões novos saindo · em uns 5 min a prévia atualiza sozinha"
        : "Cartões em dia";

  return (
    <div className={`pilula-coleta ${estado}`} role="status" aria-live="polite">
      <span className="pc-jogo">{sigla}</span>
      <span className="pc-item">
        <small>Última coleta</small>
        <b>{diaMesHora(dUltima)}</b>
        <IdadeDados desde={dUltima} agora={agora} />
      </span>
      {geradoNaHora ? null : (
        <span className="pc-item pc-cartoes">
          <small>Dados dos cartões</small>
          <b>{dCartoes ? diaMesHora(dCartoes) : "—"}</b>
        </span>
      )}
      <span className="pc-aviso">
        <IconeEstado estado={estado} />
        {aviso}
      </span>
      {jogo ? null : (
        <ul className="pc-jogos" aria-label="Última coleta de cada jogo">
          {jogos.map((j) => {
            const t = ultima?.jogos[j];
            const st: EstadoVisual = !t ? "neutro" : fora.has(j) ? "atrasado" : "em-dia";
            const d = t ? new Date(t) : null;
            return (
              <li
                key={j}
                className={st}
                title={d ? `${diaMesHora(d)} · ${haQuanto(agora - d.getTime())}${st === "atrasado" ? " · ficou de fora da última coleta, os dados são da anterior" : ""}` : "Sem coleta"}
              >
                <IconeEstado estado={st} />
                <b>{JOGOS.find((x) => x.id === j)?.sigla ?? j}</b>
                <span>{d ? diaMesHora(d).slice(-5) : "—"}</span>
              </li>
            );
          })}
          {fora.size ? <li className="pc-jogos-legenda">amarelo: ficou de fora da última coleta</li> : null}
        </ul>
      )}
    </div>
  );
}
