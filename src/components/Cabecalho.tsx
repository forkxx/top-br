import Link from "next/link";
import type { ReactNode } from "react";
import { Navegacao } from "./Navegacao";

export function AvisoFicticio() {
  return <span className="sample">Dados fictícios: nenhum nick ou número é real</span>;
}

export function Cabecalho({ titulo, lead, children }: { titulo: string; lead?: string; children?: ReactNode }) {
  return (
    <header className="hdr band">
      <div className="wrap">
        <div className="top">
          <Link className="logo" href="/">
            <i aria-hidden="true">▲</i>Top BR
          </Link>
          <Navegacao />
        </div>
        <AvisoFicticio />
        <h1>{titulo}</h1>
        {lead ? <p className="lead">{lead}</p> : null}
        {children}
      </div>
    </header>
  );
}
