"use client";

// Botão do topo do perfil: no celular abre o menu de compartilhar do próprio aparelho (WhatsApp,
// Instagram, X…) com o texto e o link; onde não há esse menu (a maioria dos PCs), copia o link.

import { useState, useSyncExternalStore } from "react";

const semInscricao = () => () => {};
const temMenuNativo = () => typeof navigator.share === "function";

export function CompartilharPerfil({ titulo, texto }: { titulo: string; texto: string }) {
  const nativo = useSyncExternalStore(semInscricao, temMenuNativo, () => false);
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("#")[0]);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      window.prompt("Copie o link do perfil:", window.location.href.split("#")[0]);
    }
  };
  const compartilhar = async () => {
    try {
      await navigator.share({ title: titulo, text: texto, url: window.location.href.split("#")[0] });
    } catch {
      // Cancelado pela pessoa: nada a fazer.
    }
  };
  return (
    <div className="perfil-acoes">
      {nativo ? (
        <button type="button" className="btn forte" onClick={compartilhar}>
          ↗ Compartilhar perfil
        </button>
      ) : null}
      <button type="button" className="btn btn-claro" onClick={copiar} aria-live="polite">
        {copiado ? "Link copiado ✓" : "Copiar link"}
      </button>
    </div>
  );
}
