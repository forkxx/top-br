import Link from "next/link";
import { comSinal } from "@/lib/formato";
import type { Destaques as TDestaques, LinhaRanking } from "@/lib/tipos";

interface Item {
  titulo: string;
  linha: LinhaRanking | null;
  texto: string;
  vazio: string;
}

export function itensDestaque(d: TDestaques): Item[] {
  return [
    {
      titulo: "Maior alta",
      linha: d.maiorAlta,
      texto: d.maiorAlta ? `subiu ${d.maiorAlta.variacaoPosicao} posições e está em #${d.maiorAlta.atual.posicaoBR}` : "",
      vazio: "ninguém subiu no período",
    },
    {
      titulo: "Maior queda",
      linha: d.maiorQueda,
      texto: d.maiorQueda ? `caiu ${-d.maiorQueda.variacaoPosicao} posições, agora #${d.maiorQueda.atual.posicaoBR}` : "",
      vazio: "ninguém caiu no período",
    },
    {
      titulo: "Mais ELO ganho",
      linha: d.maisElo,
      texto: d.maisElo ? `${comSinal(d.maisElo.variacaoElo)} pontos, agora com ${d.maisElo.atual.elo}` : "",
      vazio: "ninguém ganhou ELO no período",
    },
    d.estreante
      ? {
          titulo: "Estreia no ranking",
          linha: d.estreante,
          texto: `entrou direto em #${d.estreante.atual.posicaoBR}`,
          vazio: "",
        }
      : {
          titulo: "Líder",
          linha: d.lider,
          texto: `#1 com ${d.lider.atual.elo} de ELO`,
          vazio: "",
        },
  ];
}

export function Destaques({ destaques, jogoId }: { destaques: TDestaques; jogoId: string }) {
  return (
    <aside className="side" aria-label="Destaques do período">
      {itensDestaque(destaques).map((item) => (
        <div className="hl" key={item.titulo}>
          <small>{item.titulo}</small>
          {item.linha ? (
            <>
              <strong>
                <Link href={`/jogador/${item.linha.jogador.slug}#${jogoId}`}>{item.linha.conta.nickNoJogo}</Link>
              </strong>
              <p>{item.texto}</p>
            </>
          ) : (
            <p>{item.vazio}</p>
          )}
        </div>
      ))}
    </aside>
  );
}
