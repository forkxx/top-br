"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { inicioDoHorario } from "@/lib/agenda-coleta";
import { JOGOS } from "@/lib/jogos";
import { diaMesHora } from "@/lib/formato";
import type { JogoId } from "@/lib/tipos";

export type Coleta = {
  geradoEm: string;
  jogos: Record<string, string | null>;
  /** Último sucesso e duração da coleta de cada jogo (desde 02/12/2026; falta em cartoes.json antigos). */
  estado?: Record<string, { ultimoSucesso: string | null; duracaoS: number | null }>;
};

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
 * Pílula do estúdio: a última coleta do jogo escolhido e de que coleta são os cartões no ar,
 * em horário de Brasília. Diferentes = cartões desatualizados (em amarelo).
 * `geradoNaHora`: modelos desenhados no navegador (carta, animações), que já usam a última coleta.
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
  const jogos = jogo ? [jogo] : JOGOS.map((j) => j.id);
  const sigla = jogo ? JOGOS.find((j) => j.id === jogo)?.sigla : "Todos os jogos";
  const dUltima = maisRecente(ultima, jogos);
  const dCartoes = maisRecente(cartoes, jogos);
  // Coleta sincronizada: todos os jogos têm o mesmo horário. Um jogo que falhou fica com o horário anterior.
  const foraDoHorario = !jogo && dUltima ? foraDaColeta(ultima, jogos, dUltima) : [];

  if (!conferido) {
    return (
      <div className="pilula-coleta conferindo" role="status">
        <span className="pc-ponto" aria-hidden="true" />
        Conferindo a última coleta…
      </div>
    );
  }
  if (!dUltima) {
    return (
      <div className="pilula-coleta sem" role="status">
        <span className="pc-ponto" aria-hidden="true" />
        Não foi possível conferir a coleta agora.
      </div>
    );
  }

  const atrasado = !geradoNaHora && (!dCartoes || estadoCartoes(ultima, cartoes, jogos) === "atrasado");
  const estado = geradoNaHora ? "em-dia" : !dCartoes ? "sem" : atrasado ? "atrasado" : "em-dia";
  const aviso = geradoNaHora
    ? "Gerado na hora com a última coleta"
    : !dCartoes
      ? "Horário dos cartões indisponível"
      : atrasado
        ? "Cartões desatualizados · os novos saem em uns 5 min e a prévia atualiza sozinha"
        : "Cartões em dia";

  return (
    <div className={`pilula-coleta ${estado}`} role="status" aria-live="polite">
      <span className="pc-jogo">{sigla}</span>
      <span className="pc-item">
        <small>Última coleta</small>
        <b>{diaMesHora(dUltima)}</b>
      </span>
      {foraDoHorario.length ? (
        <span className="pc-item pc-fora" title="Falhou na última coleta: os dados deste jogo são da coleta anterior">
          <small>Ficou de fora</small>
          <b>{foraDoHorario.map((f) => `${JOGOS.find((x) => x.id === f.jogo)?.sigla ?? f.jogo}${f.em ? ` (${diaMesHora(f.em)})` : ""}`).join(", ")}</b>
        </span>
      ) : null}
      {geradoNaHora ? null : (
        <span className="pc-item pc-cartoes">
          <small>Dados dos cartões</small>
          <b>{dCartoes ? diaMesHora(dCartoes) : "—"}</b>
        </span>
      )}
      <span className="pc-aviso">
        <span className="pc-ponto" aria-hidden="true" />
        {aviso}
      </span>
    </div>
  );
}
