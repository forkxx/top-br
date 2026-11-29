"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Avatar do jogador. Recebe a URL da foto (quando a fonte fornecer) e cai
 * no ícone de interrogação se não houver foto ou se ela não carregar.
 * Com `posicao` de 1 a 3, ganha moldura de ouro, prata ou bronze.
 */
export function Avatar({
  nome,
  fotoUrl,
  uf,
  tamanho = 40,
  posicao,
  className = "",
}: {
  nome: string;
  fotoUrl?: string | null;
  uf?: string;
  tamanho?: number;
  /** Posição no ranking: o top 3 ganha anel dourado, prateado ou bronze. */
  posicao?: number | null;
  className?: string;
}) {
  const [falhou, setFalhou] = useState(false);
  const img = useRef<HTMLImageElement>(null);

  // A foto pode falhar antes de o React assumir a página; confere ao montar.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setFalhou(true);
  }, [fotoUrl]);

  const comFoto = Boolean(fotoUrl) && !falhou;
  const moldura = posicao && posicao >= 1 && posicao <= 3 ? ` moldura moldura-${posicao}` : "";
  return (
    <span
      className={`avatar${comFoto ? "" : " avatar-vazio"}${moldura} ${className}`}
      style={{ width: tamanho, height: tamanho, fontSize: Math.round(tamanho * 0.5) }}
      title={comFoto ? undefined : `${nome} sem foto`}
      aria-hidden="true"
    >
      {comFoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto externa vinda da fonte de dados
        <img ref={img} src={fotoUrl!} alt="" width={tamanho} height={tamanho} loading="lazy" onError={() => setFalhou(true)} />
      ) : (
        "?"
      )}
      {uf ? <span className="uf">{uf}</span> : null}
    </span>
  );
}
