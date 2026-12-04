"use client";

import Link from "next/link";
import LinkIntencao from "./LinkIntencao";
import { usePathname } from "next/navigation";

// Estúdio (dados de todos os jogos, cerca de 2,8 MB) e Jogadores (lista de mais de 3 mil nomes) são
// pesados: o Link padrão os pré-carregava assim que o menu aparecia, em qualquer página. Esses dois só
// pré-carregam quando a pessoa mostra intenção (mouse em cima, toque ou foco).
const PESADOS = new Set(["/jogadores", "/cartoes"]);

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
      {LINKS.map((l) => {
        const L = PESADOS.has(l.href) ? LinkIntencao : Link;
        return (
          <L key={l.href} href={l.href} aria-current={caminho.startsWith(l.prefixo) ? "page" : undefined}>
            {l.rotulo}
          </L>
        );
      })}
    </nav>
  );
}
