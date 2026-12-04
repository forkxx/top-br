"use client";

import { useEffect, useState } from "react";
import { dataHora } from "@/lib/formato";

export function relativo(ms: number) {
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 1) return "agora mesmo";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return `há ${h} h`;
  return `há ${Math.round(h / 24)} dias`;
}

/** Selo informativo "Atualizado há X min" do topo (o link para disparar a coleta fica só na pílula do rodapé). No HTML estático sai a data; no navegador, o tempo relativo. */
/** `rotulo` troca o "Atualizado" (ex.: "Coleta do WC3" na página do jogo, para não confundir com o selo geral do rodapé). */
export function AtualizadoHa({ iso, className = "", rotulo = "Atualizado" }: { iso: string; className?: string; rotulo?: string }) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    const tique = () => setAgora(Date.now());
    tique();
    const id = window.setInterval(tique, 60_000);
    return () => window.clearInterval(id);
  }, []);
  const data = new Date(iso);
  return (
    <span className={`atualizado ${className}`} title={`Coleta de ${dataHora(data)} (horário de Brasília)`}>
      <i aria-hidden="true" />
      <time dateTime={iso}>{agora === null ? `${rotulo} em ${dataHora(data)}` : `${rotulo} ${relativo(agora - data.getTime())}`}</time>
    </span>
  );
}
