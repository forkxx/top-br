"use client";

import { useEffect, useRef, useState } from "react";
import { ICONES_FACCAO, urlIconeFaccao, urlIconeFaccaoPequeno } from "@/lib/icones-faccao";
import type { JogoId } from "@/lib/tipos";

/** Ícone da raça: a imagem enviada, com o desenho próprio de reserva se ela não carregar. */
export function IconeFaccao({ jogoId, nome, className = "faccao-img" }: { jogoId: JogoId; nome: string; className?: string }) {
  const pequeno = className === "raca-img" || className === "filtro-img";
  const url = pequeno ? urlIconeFaccaoPequeno(jogoId, nome) : urlIconeFaccao(jogoId, nome);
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
      <img ref={img} className={className} src={url} alt="" aria-hidden="true" width={pequeno ? 48 : 96} height={pequeno ? 48 : 96} decoding="async" onError={() => setFalhou(true)} />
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

/**
 * Ícone da raça antes do nick (só no Warcraft III e no StarCraft II). Sem pílula nem texto
 * visível: o nome da raça fica no title (dica ao passar o mouse) e no aria-label.
 */
export function IconeRaca({ jogoId, nome, cor, rotulo }: { jogoId: JogoId; nome: string; cor: string; rotulo?: string }) {
  const texto = rotulo ? `${rotulo}: ${nome}` : nome;
  return (
    <span className="raca-ico" style={{ "--cf": cor } as React.CSSProperties} title={texto} role="img" aria-label={texto}>
      <IconeFaccao jogoId={jogoId} nome={nome} className="raca-img" />
    </span>
  );
}
