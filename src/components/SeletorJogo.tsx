import Link from "next/link";
import { JOGOS } from "@/lib/jogos";
import type { JogoId } from "@/lib/tipos";

/** Botões de jogo do cabeçalho. `href` monta o destino de cada jogo. */
export function SeletorJogo({ ativo, href }: { ativo?: JogoId; href: (id: JogoId) => string }) {
  return (
    <nav className="games" aria-label="Escolha o jogo">
      {JOGOS.map((j) => (
        <Link key={j.id} href={href(j.id)} aria-current={j.id === ativo ? "page" : undefined}>
          <b>{j.sigla}</b>
          <span>{j.nome}</span>
        </Link>
      ))}
    </nav>
  );
}
