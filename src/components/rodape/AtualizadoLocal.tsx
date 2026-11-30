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

/** "Atualizado há 4 h · 03:20", com o horário no fuso de quem está vendo. */
export function AtualizadoLocal({ iso }: { iso: string }) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    const tique = () => setAgora(Date.now());
    tique();
    const id = window.setInterval(tique, 60_000);
    return () => window.clearInterval(id);
  }, []);
  const data = new Date(iso);
  if (agora === null) {
    return (
      <a className="atualizado" href={COLETA_MANUAL_URL} target="_blank" rel="noopener noreferrer" title="Clique para atualizar agora no GitHub (Run workflow)">
        <i aria-hidden="true" />
        <time dateTime={iso}>Última coleta geral em {dataHora(data)}</time>
      </a>
    );
  }
  const mesmoDia = new Date(agora).toDateString() === data.toDateString();
  const hora = data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const dia = mesmoDia ? "" : `${data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} `;
  const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <a
      className="atualizado"
      href={COLETA_MANUAL_URL}
      target="_blank"
      rel="noopener noreferrer"
      title={`Última coleta: ${data.toLocaleString("pt-BR")} (seu fuso: ${fuso}). Clique para atualizar agora no GitHub (Run workflow)`}
    >
      <i aria-hidden="true" />
      <time dateTime={iso}>
        Última coleta geral {relativo(agora - data.getTime())} · {dia}
        {hora}
      </time>
    </a>
  );
}
