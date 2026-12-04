"use client";

import { useEffect, useRef, type ReactNode } from "react";

const CELULAR = "(max-width: 600px)";

/** Seção do rodapé que fica aberta no computador e vira sanfona fechada (com "+") no celular. */
export function Sanfona({ titulo, children }: { titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const mq = window.matchMedia(CELULAR);
    const ajustar = () => {
      if (ref.current) ref.current.open = !mq.matches;
    };
    ajustar();
    mq.addEventListener("change", ajustar);
    return () => mq.removeEventListener("change", ajustar);
  }, []);
  return (
    <details className="sanfona" open ref={ref}>
      <summary
        onClick={(e) => {
          // No computador a seção fica sempre aberta.
          if (!window.matchMedia(CELULAR).matches) e.preventDefault();
        }}
      >
        <h3>{titulo}</h3>
      </summary>
      {children}
    </details>
  );
}
