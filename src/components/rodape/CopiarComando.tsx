"use client";

import { useState } from "react";

/** Bloco com um texto pronto e o botão "Copiar". */
export function CopiarComando({ texto, rotulo }: { texto: string; rotulo: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // Navegadores antigos ou sem permissão: seleciona e copia do jeito clássico.
      const campo = document.createElement("textarea");
      campo.value = texto;
      campo.setAttribute("readonly", "");
      campo.style.position = "fixed";
      campo.style.opacity = "0";
      document.body.appendChild(campo);
      campo.select();
      document.execCommand("copy");
      campo.remove();
    }
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className="copiar-comando">
      <code aria-label={rotulo}>{texto}</code>
      <button type="button" onClick={copiar} aria-live="polite">
        {copiado ? "Copiado ✓" : "Copiar"}
      </button>
    </div>
  );
}
