import Link from "next/link";
import type { CSSProperties } from "react";
import { JOGOS } from "@/lib/jogos";
import type { JogoId } from "@/lib/tipos";
import { IconeJogo } from "./IconeJogo";

/** Botões de jogo do cabeçalho, cada um com a cor do jogo. `href` monta o destino. */
export function SeletorJogo({ ativo, href }: { ativo?: JogoId; href: (id: JogoId) => string }) {
  return (
    <nav className="games" aria-label="Escolha o jogo">
      {JOGOS.map((j) => (
        <Link
          key={j.id}
          href={href(j.id)}
          aria-current={j.id === ativo ? "page" : undefined}
          style={{ "--c": j.cor, "--ct": j.corTexto } as CSSProperties}
        >
          <IconeJogo id={j.id} />
          <b>{j.sigla}</b>
          <span>{j.nome}</span>
        </Link>
      ))}
    </nav>
  );
}
