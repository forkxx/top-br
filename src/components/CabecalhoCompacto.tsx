"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "@/components/LinkIntencao";
import { JOGOS } from "@/lib/jogos";
import { IconeJogo } from "./IconeJogo";
import { LogoIcone } from "./LogoIcone";

/**
 * Cabeçalho fino (48 px) do celular: aparece quando a pessoa rola para cima depois de descer um
 * pouco e some ao rolar para baixo. Logo, os jogos (o atual marcado) e a busca de jogadores.
 */
export function CabecalhoCompacto() {
  const caminho = usePathname() ?? "";
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    let ultimo = window.scrollY;
    let pedido = 0;
    const aoRolar = () => {
      if (pedido) return;
      pedido = requestAnimationFrame(() => {
        pedido = 0;
        const y = window.scrollY;
        const delta = y - ultimo;
        if (y < 300) setVisivel(false);
        else if (delta < -6) setVisivel(true);
        else if (delta > 6) setVisivel(false);
        if (Math.abs(delta) > 6 || y < 300) ultimo = y;
      });
    };
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => {
      window.removeEventListener("scroll", aoRolar);
      if (pedido) cancelAnimationFrame(pedido);
    };
  }, []);

  // Trocar de página esconde o cabeçalho até a próxima rolagem para cima.
  const [caminhoVisto, setCaminhoVisto] = useState(caminho);
  if (caminhoVisto !== caminho) {
    setCaminhoVisto(caminho);
    setVisivel(false);
  }

  // Com o cabeçalho à vista, o que é grudado no topo (cabeçalho das tabelas, abas do estúdio) desce 48 px.
  useEffect(() => {
    document.documentElement.classList.toggle("cc-visivel", visivel);
  }, [visivel]);

  const atual = caminho.match(/\/ranking\/([^/]+)/)?.[1];
  return (
    <div className={`cabecalho-compacto${visivel ? " visivel" : ""}`} aria-hidden={!visivel} inert={!visivel}>
      <Link href="/" className="cc-logo" aria-label="Início">
        <LogoIcone />
      </Link>
      <ul className="cc-jogos">
        {JOGOS.map((j) => (
          <li key={j.id}>
            <Link
              href={`/ranking/${j.id}`}
              aria-label={`Ranking de ${j.nome}`}
              aria-current={atual === j.id ? "page" : undefined}
            >
              <IconeJogo id={j.id} tamanho={26} />
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/jogadores" className="cc-busca" aria-label="Buscar jogador">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 5 5" />
        </svg>
      </Link>
    </div>
  );
}
