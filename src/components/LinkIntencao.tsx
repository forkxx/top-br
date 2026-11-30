"use client";

// Link que só pré-carrega a página quando a pessoa mostra intenção (mouse em cima, toque ou foco),
// e não assim que o link aparece na tela. Com o Link padrão, abrir o início no celular buscava
// 52 páginas em segundo plano (252 KB) antes de qualquer toque; num protótipo, cortar isso deixou
// o início 39% mais leve e o ranking 35% mais leve, com o mesmo LCP.
// Receita da documentação do Next (guia "Prefetching", seção "Hover-triggered prefetch").
// Menus com poucos links (cabeçalho, navegação, seletor de jogo) continuam com o Link padrão.

import Link from "next/link";
import { useState, type ComponentProps } from "react";

export default function LinkIntencao({ onMouseEnter, onTouchStart, onFocus, ...props }: ComponentProps<typeof Link>) {
  const [ativo, setAtivo] = useState(false);
  return (
    <Link
      {...props}
      prefetch={ativo ? null : false}
      onMouseEnter={(e) => {
        setAtivo(true);
        onMouseEnter?.(e);
      }}
      onTouchStart={(e) => {
        setAtivo(true);
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        setAtivo(true);
        onFocus?.(e);
      }}
    />
  );
}
