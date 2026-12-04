import type { Metadata } from "next";
import { metadadosDaPagina } from "@/lib/compartilhar";
import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { EstudioCartoes, EsqueletoEstudio } from "@/components/EstudioCartoes";
import { JOGOS } from "@/lib/jogos";
import { rankingDoJogo } from "@/lib/ranking";
import type { JogoId } from "@/lib/tipos";
import { todasAnimacoes } from "@/lib/animacao";
import { todasAnimacoesInternacionais } from "@/lib/animacao-internacional";

export const metadata: Metadata = metadadosDaPagina({
  titulo: "Estúdio de cartões",
  descricao: "Cartões prontos para postar no feed e nos stories com o ranking dos brasileiros em cada jogo de RTS.",
  caminho: "/cartoes/",
});

export default function Page() {
  const jogadores = {} as Record<JogoId, { slug: string; nick: string; posicao: number }[]>;
  for (const j of JOGOS) {
    // Cartões de jogador saem para todo o ranking: gerados no navegador.
    jogadores[j.id] = rankingDoJogo(j.id, "7d").map((l) => ({ slug: l.jogador.slug, nick: l.conta.nickNoJogo, posicao: l.atual.posicaoBR }));
  }
  // Só o índice das animações (chave → jogo e raça); os dados de cada uma vêm em JSON quando ela é aberta.
  const animacoes = Object.fromEntries(
    Object.entries({ ...todasAnimacoes(), ...todasAnimacoesInternacionais() }).map(([k, a]) => [k, { jogoId: a.jogoId, raca: a.raca ?? null }]),
  );
  return (
    <>
      <Cabecalho titulo="Estúdio de cartões" />
      <main className="band cards">
        <div className="wrap">
          <Suspense fallback={<EsqueletoEstudio />}>
            <EstudioCartoes jogadores={jogadores} animacoes={animacoes} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
