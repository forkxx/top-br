"use client";

import { useEffect, useRef, useState } from "react";
import { ICONES_FACCAO, urlIconeFaccao } from "@/lib/icones-faccao";

/** Ícone da raça: a imagem enviada, com o desenho próprio de reserva se ela não carregar. */
export function IconeFaccao({ nome, className = "faccao-img" }: { nome: string; className?: string }) {
  const url = urlIconeFaccao(nome);
  const [falhou, setFalhou] = useState(false);
  const img = useRef<HTMLImageElement>(null);

  // A imagem pode falhar antes de o React assumir a página; confere ao montar.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setFalhou(true);
  }, [url]);

  if (url && !falhou) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- export estático, sem otimizador de imagens
      <img ref={img} className={className} src={url} alt="" aria-hidden="true" width={96} height={96} decoding="async" onError={() => setFalhou(true)} />
    );
  }
  const icone = ICONES_FACCAO[nome];
  if (icone) {
    return (
      <svg className="faccao-ico" viewBox="0 0 16 16" aria-hidden="true">
        <path d={icone} fillRule="evenodd" />
      </svg>
    );
  }
  return <i aria-hidden="true" />;
}

/** Selo da raça do jogador (só no Warcraft III). */
export function SeloFaccao({ nome, cor, rotulo }: { nome: string; cor: string; rotulo?: string }) {
  return (
    <span className="faccao" style={{ "--cf": cor } as React.CSSProperties} title={rotulo ? `${rotulo}: ${nome}` : nome}>
      <IconeFaccao nome={nome} />
      {nome}
    </span>
  );
}
