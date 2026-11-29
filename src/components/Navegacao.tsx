"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/ranking/wc3", rotulo: "Rankings", prefixo: "/ranking" },
  { href: "/mundial", rotulo: "Mundial", prefixo: "/mundial" },
  { href: "/jogadores", rotulo: "Jogadores", prefixo: "/jogador" },
  { href: "/cartoes", rotulo: "Cartões", prefixo: "/cartoes" },
  { href: "/sobre", rotulo: "Sobre", prefixo: "/sobre" },
];

export function Navegacao() {
  const caminho = usePathname();
  return (
    <nav className="nav" aria-label="Principal">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={caminho.startsWith(l.prefixo) ? "page" : undefined}>
          {l.rotulo}
        </Link>
      ))}
    </nav>
  );
}
