"use client";

// Pílula "Atualizado há X" da página inicial que abre um balão com o status de cada jogo:
// hora da coleta, quantos subiram e caíram desde a anterior e a próxima coleta.
// Os números vêm de /cartoes/coleta/ultima.json, o mesmo arquivo do status do estúdio.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { proximoHorario } from "@/lib/agenda-coleta";
import { dataHora, diaMesHora } from "@/lib/formato";
import { JOGOS } from "@/lib/jogos";
import { relativo } from "./AtualizadoHa";
import type { Coleta } from "./PilulaColeta";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Jogos cuja fonte não informa partidas (a ladder da CBSC2 não traz vitórias e derrotas). */
export const SEM_PARTIDAS = new Set(["sc2"]);

const hora = (d: Date) => diaMesHora(d).slice(-5);

export function StatusPilula({ iso }: { iso: string }) {
  const [agora, setAgora] = useState<number | null>(null);
  const [aberto, setAberto] = useState(false);
  const [coleta, setColeta] = useState<Coleta | null>(null);
  const caixa = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const tique = () => setAgora(Date.now());
    tique();
    const id = window.setInterval(tique, 60_000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (!aberto) return;
    if (!coleta)
      fetch(`${BASE}/cartoes/coleta/ultima.json?t=${Date.now()}`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((c: Coleta | null) => c && setColeta(c))
        .catch(() => {});
    const fora = (e: MouseEvent) => caixa.current && !caixa.current.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto, coleta]);
  const data = new Date(iso);
  const texto = agora === null ? `Atualizado em ${dataHora(data)}` : `Atualizado ${relativo(agora - data.getTime())}`;
  const proxima = agora === null ? null : new Date(proximoHorario(agora));
  return (
    <span className="status-pilula" ref={caixa}>
      <button type="button" className="atualizado" aria-expanded={aberto} aria-controls="status-balao" onClick={() => setAberto((a) => !a)} title={`Coleta de ${dataHora(data)} (horário de Brasília)`}>
        <i aria-hidden="true" />
        <time dateTime={iso}>{texto}</time>
        <span className="status-seta" aria-hidden="true">▾</span>
      </button>
      {aberto ? (
        <div className="status-balao" id="status-balao" role="dialog" aria-label="Status da coleta por jogo">
          <b className="status-titulo">Coleta de {dataHora(data)}</b>
          <ul>
            {JOGOS.map((j) => {
              const em = coleta?.jogos[j.id] ? new Date(coleta.jogos[j.id]!) : null;
              const m = coleta?.movimento?.[j.id] ?? null;
              return (
                <li key={j.id}>
                  <span className="status-jogo">
                    <i aria-hidden="true" className={em ? "ok" : ""} />
                    <b>{j.sigla}</b>
                    <small>{em ? hora(em) : coleta ? "—" : "…"}</small>
                  </span>
                  <span className="status-mov">
                    {m ? (
                      <>
                        {SEM_PARTIDAS.has(j.id) ? null : <span>{m.jogaram} jogaram</span>}
                        <span className="sobe">▲ {m.subiram}</span>
                        <span className="cai">▼ {m.cairam}</span>
                      </>
                    ) : coleta ? (
                      <span>sem comparação</span>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="status-rodape">
            {proxima ? <>Próxima coleta por volta de {hora(proxima)} · </> : null}
            <Link href="/cartoes" prefetch={false}>
              ver status completo
            </Link>
          </p>
        </div>
      ) : null}
    </span>
  );
}
