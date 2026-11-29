"use client";

import { useEffect, useState } from "react";
import { COLETA_MANUAL_URL } from "@/lib/marca";

const CHAVE = "topbr-admin";

/**
 * Link "Sincronizar agora", escondido de quem visita.
 * Abra o site com ?admin=1 uma vez para mostrar o link neste navegador; ?admin=0 esconde de novo.
 * Não é proteção: o botão do GitHub Actions só funciona para quem administra o repositório.
 */
export function SincronizarAdmin() {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    const ler = () => {
      const p = new URLSearchParams(window.location.search).get("admin");
      try {
        if (p === "1") localStorage.setItem(CHAVE, "1");
        if (p === "0") localStorage.removeItem(CHAVE);
        setAdmin(p === "1" || (p !== "0" && localStorage.getItem(CHAVE) === "1"));
      } catch {
        setAdmin(p === "1");
      }
    };
    ler();
  }, []);
  if (!admin) return null;
  return (
    <span className="sincronizar-admin">
      <a
        href={COLETA_MANUAL_URL}
        target="_blank"
        rel="noopener noreferrer"
        title="Abre o GitHub Actions: clique em Run workflow para coletar todos os jogos e republicar o site."
      >
        Sincronizar agora ↗
      </a>
      <small>leva uns 5 min · ?admin=0 esconde</small>
    </span>
  );
}
