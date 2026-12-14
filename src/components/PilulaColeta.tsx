"use client";

import type React from "react";
import { createContext, useContext, useEffect, useState } from "react";
import { inicioDoHorario } from "@/lib/agenda-coleta";
import { NOME_ESTADO, type EstadoVisual } from "@/lib/progresso-coleta";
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

/** Ícone do estado: o mesmo símbolo e a mesma cor na barra e na régua. */
export function IconeEstado({ estado, rotulo }: { estado: EstadoVisual; rotulo?: string }) {
  return (
    <span className={`ic-estado ${estado}`} role="img" aria-label={rotulo ?? NOME_ESTADO[estado]}>
      <svg viewBox="0 0 16 16" aria-hidden="true">{SIMBOLO_ESTADO[estado]}</svg>
    </span>
  );
}

/**
 * Símbolos desenhados em SVG (antes eram caracteres de texto): ficam centrados e inteiros em qualquer
 * tamanho e fonte, sem o "!" cortado e o "✓" torto que apareciam nos círculos pequenos da legenda.
 */
const SIMBOLO_ESTADO: Record<EstadoVisual, React.ReactNode> = {
  "em-dia": <path d="M4.2 8.4l2.6 2.6 5-5.4" />,
  atualizando: (
    <>
      <path d="M12 8a4 4 0 1 1-1.3-2.95" />
      <path d="M11.2 2.6v2.7H8.5" />
    </>
  ),
  atrasado: (
    <>
      <path d="M8 3.8v4.9" />
      <circle cx="8" cy="11.9" r="1.35" />
    </>
  ),
  falhou: <path d="M5 5l6 6M11 5l-6 6" />,
  neutro: <path d="M4.5 8h0M8 8h0M11.5 8h0" />,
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
    // No celular o navegador pode congelar a aba e devolvê-la da memória (bfcache) sem
    // "visibilitychange"; o "pageshow" com `persisted` cobre esse caso.
    const aoRestaurar = (e: PageTransitionEvent) => e.persisted && conferir();
    window.addEventListener("pageshow", aoRestaurar);
    return () => {
      vivo = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", aoVoltar);
      window.removeEventListener("pageshow", aoRestaurar);
    };
  }, []);
  return { ultima, cartoes, conferido };
}

export function ProvedorVersao({ versao, children }: { versao: string | null; children: React.ReactNode }) {
  return <VersaoCartoes.Provider value={versao}>{children}</VersaoCartoes.Provider>;
}
