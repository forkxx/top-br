import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Avatar } from "@/components/Avatar";
import { Cabecalho } from "@/components/Cabecalho";
import { JOGADORES, LISTA } from "@/lib/dados";
import { buscarJogo } from "@/lib/jogos";
import { contasDoJogador } from "@/lib/ranking";
import { IconeJogo } from "@/components/IconeJogo";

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
            {jogadores.length} jogadores.{" "}
            {LISTA.regra === "pais"
              ? "Entram as contas com país BR no perfil da fonte, mais as da lista curada do Top BR. No StarCraft II, os inscritos na ladder da CBSC2."
              : "Entram só as contas da lista curada do Top BR."}
          </p>
          <ul className="lista-jogadores">
            {jogadores.map(({ jogador, contas }, i) => (
              <li key={jogador.id} className="entrada" style={{ "--i": i } as CSSProperties}>
                <Link href={`/jogador/${jogador.slug}`}>
                  <Avatar nome={jogador.nick} fotoUrl={jogador.fotoUrl} uf={jogador.uf} tamanho={44} />
                  <span>
                    <b>{jogador.nick}</b>
                    <span className="meta jogos-jogador">
                      {contas.map((c) => (
                        <span key={c.id}>
                          <IconeJogo id={c.jogoId} />
                          {buscarJogo(c.jogoId)!.sigla}
                        </span>
                      ))}
                    </span>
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
