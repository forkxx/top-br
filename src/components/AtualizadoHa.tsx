"use client";

import { useEffect, useState } from "react";
import { dataHora } from "@/lib/formato";
import { COLETA_MANUAL_URL } from "@/lib/marca";

function relativo(ms: number) {
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 1) return "agora mesmo";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return `há ${h} h`;
  return `há ${Math.round(h / 24)} dias`;
}

/** Selo "Atualizado há X min", com link para disparar a coleta manual no GitHub Actions. No HTML estático sai a data; no navegador, o tempo relativo. */
export function AtualizadoHa({ iso, className = "" }: { iso: string; className?: string }) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    const tique = () => setAgora(Date.now());
    tique();
    const id = window.setInterval(tique, 60_000);
    return () => window.clearInterval(id);
  }, []);
  const data = new Date(iso);
  return (
    <a
      className={`atualizado ${className}`}
      href={COLETA_MANUAL_URL}
      target="_blank"
      rel="noopener noreferrer"
      title={`Coleta de ${dataHora(data)} (horário de Brasília). Clique para atualizar agora no GitHub (Run workflow)`}
    >
      <i aria-hidden="true" />
      <time dateTime={iso}>{agora === null ? `Atualizado em ${dataHora(data)}` : `Atualizado ${relativo(agora - data.getTime())}`}</time>
    </a>
  );
}
