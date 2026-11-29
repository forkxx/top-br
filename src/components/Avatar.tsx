"use client";

import { useEffect, useRef, useState } from "react";
import type { JogoId } from "@/lib/tipos";
import { IconeFaccao } from "./SeloFaccao";

/**
 * Avatar do jogador. Recebe a URL da foto (quando a fonte fornecer) e cai
 * no ícone de interrogação se não houver foto ou se ela não carregar.
 * Com `posicao` de 1 a 3, ganha moldura de ouro, prata ou bronze.
 * Com `raca` (SC2 sem foto, ver racaNoLugarDaFoto), o ícone da raça entra no lugar do "?".
 */
export function Avatar({
  nome,
  fotoUrl,
  uf,
  tamanho = 40,
  posicao,
  className = "",
  raca,
}: {
  nome: string;
  fotoUrl?: string | null;
  uf?: string;
  tamanho?: number;
  /** Posição no ranking: o top 3 ganha anel dourado, prateado ou bronze. */
  posicao?: number | null;
  className?: string;
  /** Raça a mostrar quando não houver foto (só SC2). */
  raca?: { jogoId: JogoId; nome: string } | null;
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
      className={`avatar${comFoto ? "" : " avatar-vazio"}${!comFoto && raca ? " avatar-raca" : ""}${moldura} ${className}`}
      style={{ width: tamanho, height: tamanho, fontSize: Math.round(tamanho * 0.5) }}
      title={comFoto ? undefined : raca ? `${nome} (${raca.nome})` : `${nome} sem foto`}
      aria-hidden="true"
    >
      {comFoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto externa vinda da fonte de dados
        <img ref={img} src={fotoUrl!} alt="" width={tamanho} height={tamanho} loading="lazy" onError={() => setFalhou(true)} />
      ) : raca ? (
        <IconeFaccao jogoId={raca.jogoId} nome={raca.nome} className="avatar-raca-img" />
      ) : (
        "?"
      )}
      {uf ? <span className="uf">{uf}</span> : null}
    </span>
  );
}
