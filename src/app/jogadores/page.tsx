import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { JOGADORES } from "@/lib/dados-ficticios";
import { iniciais } from "@/lib/formato";
import { buscarJogo } from "@/lib/jogos";
import { contasDoJogador } from "@/lib/ranking";

export const metadata: Metadata = { title: "Jogadores" };

export default function Page() {
  const jogadores = JOGADORES.map((j) => ({ jogador: j, contas: contasDoJogador(j.id) }))
    .filter((x) => x.contas.length > 0)
    .sort((a, b) => a.jogador.nick.localeCompare(b.jogador.nick, "pt-BR"));
  return (
    <>
      <Cabecalho
        titulo="Jogadores brasileiros"
        lead="Todos os jogadores acompanhados pelo Top BR, com os jogos em que aparecem no ranking."
      />
      <main className="band">
        <div className="wrap">
          <p className="meta" style={{ fontSize: 15, margin: 0 }}>
            {jogadores.length} jogadores fictícios. Na versão com dados reais, a lista vem da curadoria de
            nacionalidade.
          </p>
          <ul className="lista-jogadores">
            {jogadores.map(({ jogador, contas }) => (
              <li key={jogador.id}>
                <Link href={`/jogador/${jogador.slug}`}>
                  <span className="av" aria-hidden="true">
                    {iniciais(jogador.nick)}
                  </span>
                  <span>
                    <b>{jogador.nick}</b>
                    <span className="meta">{contas.map((c) => buscarJogo(c.jogoId)!.sigla).join(" · ")}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </>
  );
}
