import type { Metadata } from "next";
import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { EstudioCartoes } from "@/components/EstudioCartoes";
import { MODELOS, legendaCartao } from "@/lib/cartoes";
import { JOGOS, PERIODOS } from "@/lib/jogos";

export const metadata: Metadata = { title: "Estúdio de cartões" };

export default function Page() {
  const legendas: Record<string, string> = {};
  for (const j of JOGOS)
    for (const p of PERIODOS)
      for (const m of MODELOS) legendas[`${j.id}|${p.id}|${m.id}`] = legendaCartao(j.id, p.id, m.id);
  return (
    <>
      <Cabecalho
        titulo="Estúdio de cartões"
        lead="Escolha o jogo, o período e o modelo. Cada cartão sai em PNG para feed (1080×1080) e stories (1080×1920), com legenda pronta para copiar."
      />
      <main className="band cards">
        <div className="wrap">
          <Suspense fallback={<p className="meta">Carregando o estúdio…</p>}>
            <EstudioCartoes legendas={legendas} />
          </Suspense>
        </div>
      </main>
    </>
  );
}
