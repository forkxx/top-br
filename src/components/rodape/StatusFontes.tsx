"use client";

import { useEffect, useState } from "react";

export interface FonteStatus {
  /** Nome da fonte, como aparece no crédito ("W3Champions"). */
  nome: string;
  /** Siglas dos jogos que vêm dessa fonte ("AoM · AoE2"). */
  jogos: string;
  /** Último sucesso de coleta (ISO), o mais antigo entre os jogos da fonte. */
  ultimoSucesso: string | null;
  /** Maior número de falhas seguidas entre os jogos da fonte. */
  falhas: number;
}

type Nivel = "ok" | "atraso" | "falha" | "?";

// Coleta a cada 6 h: até 2 intervalos sem coletar é normal (verde),
// até 4 é atraso (amarelo), mais do que isso ou 3 falhas seguidas é vermelho.
function nivel(f: FonteStatus, agora: number): Nivel {
  if (!f.ultimoSucesso) return "falha";
  const horas = (agora - new Date(f.ultimoSucesso).getTime()) / 3_600_000;
  if (horas > 24 || f.falhas >= 3) return "falha";
  if (horas > 12 || f.falhas > 0) return "atraso";
  return "ok";
}

const TEXTO: Record<Nivel, string> = {
  ok: "coleta em dia",
  atraso: "coleta atrasada",
  falha: "coleta com problema",
  "?": "verificando",
};

function quando(iso: string | null, agora: number) {
  if (!iso) return "nenhuma coleta com sucesso";
  const h = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 3_600_000));
  return h < 1 ? "última coleta há menos de 1 h" : `última coleta há ${h} h`;
}

/** Fontes em uma linha: um chip por fonte com ponto verde, amarelo ou vermelho. */
export function StatusFontes({ fontes }: { fontes: FonteStatus[] }) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    const tique = () => setAgora(Date.now());
    tique();
    const id = window.setInterval(tique, 60_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <ul className="fontes-linha">
      {fontes.map((f) => {
        const n: Nivel = agora === null ? "?" : nivel(f, agora);
        const dica = `${f.nome} (${f.jogos}): ${TEXTO[n]}${agora === null ? "" : ` · ${quando(f.ultimoSucesso, agora)}`}${f.falhas ? ` · ${f.falhas} falha(s) seguida(s)` : ""}`;
        return (
          <li key={f.nome} className={`fonte-chip fonte-${n === "?" ? "nd" : n}`} title={dica} tabIndex={0} aria-label={dica}>
            <i aria-hidden="true" />
            {f.nome}
          </li>
        );
      })}
    </ul>
  );
}
