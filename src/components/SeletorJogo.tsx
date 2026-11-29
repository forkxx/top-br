import Link from "next/link";
import type { CSSProperties } from "react";
import { JOGOS } from "@/lib/jogos";
import { totalRastreado } from "@/lib/ranking";
import type { JogoId } from "@/lib/tipos";
import { IconeJogo } from "./IconeJogo";

/**
 * Chips de jogo do cabeçalho: ícone, sigla, nome e quantos brasileiros o ranking
 * acompanha. Cada chip leva a cor do jogo. `href` monta o destino.
 */
export function SeletorJogo({ ativo, href }: { ativo?: JogoId; href: (id: JogoId) => string }) {
  return (
    <nav className="games" aria-label="Escolha o jogo">
      {JOGOS.map((j) => {
        const n = totalRastreado(j.id);
        return (
          <Link
            key={j.id}
            href={href(j.id)}
            aria-current={j.id === ativo ? "page" : undefined}
            style={{ "--c": j.cor, "--ct": j.corTexto } as CSSProperties}
            title={`${j.nome}: ${n} ${n === 1 ? "brasileiro" : "brasileiros"} no ranking`}
          >
            <IconeJogo id={j.id} />
            <span className="games-txt">
              <b>{j.sigla}</b>
              <span>{j.nome}</span>
            </span>
            <small className="games-n">
              {n}
              <span className="sr-only"> brasileiros no ranking</span>
            </small>
          </Link>
        );
      })}
    </nav>
  );
}
