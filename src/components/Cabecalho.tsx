import Link from "next/link";
import type { ReactNode } from "react";
import { LogoIcone } from "./LogoIcone";
import { Navegacao } from "./Navegacao";

export function Cabecalho({
  titulo,
  lead,
  icone,
  children,
}: {
  titulo: string;
  lead?: string;
  /** Ícone ao lado do título (na página de um jogo, o ícone do jogo). */
  icone?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="hdr band">
      <div className="wrap">
        <div className="top">
          <Link className="logo" href="/">
            <LogoIcone />
            <span>
              Top <b>BR</b>
            </span>
          </Link>
          <Navegacao />
        </div>
        {icone ? (
          <div className="titulo-com-icone">
            {icone}
            <h1>{titulo}</h1>
          </div>
        ) : (
          <h1>{titulo}</h1>
        )}
        {lead ? <p className="lead">{lead}</p> : null}
        {children}
      </div>
    </header>
  );
}
