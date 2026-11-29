"use client";

/** Botão para voltar ao topo da página. */
export function VoltarTopo() {
  return (
    <button
      type="button"
      className="voltar-topo"
      onClick={() => {
        const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: suave ? "smooth" : "auto" });
      }}
    >
      <span aria-hidden="true">↑</span> Voltar ao topo
    </button>
  );
}
