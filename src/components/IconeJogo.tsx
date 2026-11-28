"use client";

import { useEffect, useRef, useState } from "react";
import type { JogoId } from "@/lib/tipos";

// No GitHub Pages o site fica em /top-br, e um <img> comum não recebe o basePath sozinho.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function urlIconeJogo(id: JogoId) {
  return `${BASE}/icones/jogos/${id}.webp`;
}

/** Ícone do jogo (fundo transparente). Some sem quebrar o layout se a imagem não carregar. */
export function IconeJogo({ id, tamanho, className = "" }: { id: JogoId; tamanho?: number; className?: string }) {
  const [falhou, setFalhou] = useState(false);
  const img = useRef<HTMLImageElement>(null);

  // A imagem pode falhar antes de o React assumir a página; confere ao montar.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setFalhou(true);
  }, [id]);

  if (falhou) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- export estático, sem otimizador de imagens
    <img
      ref={img}
      className={`icone-jogo ${className}`}
      src={urlIconeJogo(id)}
      alt=""
      aria-hidden="true"
      width={tamanho ?? 128}
      height={tamanho ?? 128}
      style={tamanho ? { width: tamanho, height: tamanho } : undefined}
      decoding="async"
      onError={() => setFalhou(true)}
    />
  );
}
