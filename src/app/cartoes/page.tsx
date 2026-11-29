import type { Metadata } from "next";
import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { EstudioCartoes, EsqueletoEstudio } from "@/components/EstudioCartoes";
import { MODELOS_RANKING, jogadoresComCartao, legendaCapa, legendaCarta, legendaCartao, legendaCartaoJogador } from "@/lib/cartoes";
import { legendaAbertura } from "@/lib/capa-abertura";
import { JOGOS, PERIODOS } from "@/lib/jogos";
import type { JogoId } from "@/lib/tipos";

export const metadata: Metadata = { title: "Estúdio de cartões" };

export default function Page() {
  const legendas: Record<string, string> = { abertura: legendaAbertura() };
  const jogadores = {} as Record<JogoId, { slug: string; nick: string; posicao: number }[]>;
  for (const j of JOGOS) {
    jogadores[j.id] = jogadoresComCartao(j.id);
    legendas[`${j.id}|capa`] = legendaCapa(j.id);
    for (const x of jogadores[j.id]) legendas[`${j.id}|carta|${x.slug}`] = legendaCarta(j.id, x.slug);
    for (const p of PERIODOS) {
      for (const m of MODELOS_RANKING) legendas[`${j.id}|${p.id}|${m.id}`] = legendaCartao(j.id, p.id, m.id);
      for (const x of jogadores[j.id]) legendas[`${j.id}|${p.id}|jogador|${x.slug}`] = legendaCartaoJogador(j.id, p.id, x.slug);
    }
  }
  return (
    <>
      <Cabecalho
        titulo="Estúdio de cartões"
        lead="Escolha o jogo, o período e o modelo. A capa de abertura (o #1 de cada jogo) e a capa de cada jogo (top 3 em cartas colecionáveis) saem em feed 4:5 e stories 9:16. Cada cartão sai em PNG para stories (9:16), feed (1:1), vídeo horizontal (16:9) e thumbnail do YouTube (1280×720), mais a carta colecionável de cada jogador, com legenda pronta para copiar."
      />
      <main className="band cards">
        <div className="wrap">
          <Suspense fallback={<EsqueletoEstudio />}>
            <EstudioCartoes legendas={legendas} jogadores={jogadores} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
