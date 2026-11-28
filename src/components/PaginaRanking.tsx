import Link from "next/link";
import { dataHora } from "@/lib/formato";
import { PERIODOS, PERIODO_PADRAO, infoPeriodo } from "@/lib/jogos";
import { dataDaColeta, destaquesDoRanking, rankingDoJogo } from "@/lib/ranking";
import type { Jogo, JogoId, Periodo } from "@/lib/tipos";
import { Cabecalho } from "./Cabecalho";
import { Destaques } from "./Destaques";
import { SeletorJogo } from "./SeletorJogo";
import { TabelaRanking } from "./TabelaRanking";

export function hrefRanking(jogoId: JogoId, periodo: Periodo = PERIODO_PADRAO) {
  return periodo === PERIODO_PADRAO ? `/ranking/${jogoId}` : `/ranking/${jogoId}/${periodo}`;
}

export function PaginaRanking({ jogo, periodo }: { jogo: Jogo; periodo: Periodo }) {
  const linhas = rankingDoJogo(jogo.id, periodo);
  const destaques = destaquesDoRanking(linhas);
  const info = infoPeriodo(periodo);
  return (
    <>
      <Cabecalho
        titulo={`Os melhores brasileiros de ${jogo.nome}`}
        lead="Ranking dos jogadores brasileiros por ELO, com quem subiu, quem caiu e cartões prontos para postar."
      >
        <SeletorJogo ativo={jogo.id} href={(id) => hrefRanking(id, periodo)} />
      </Cabecalho>
      <main className="band" id="ranking">
        <div className="wrap main">
          <div>
            <div className="bar">
              <h2>
                Ranking brasileiro · {jogo.sigla}
              </h2>
              <nav className="seg" aria-label="Período da variação">
                {PERIODOS.map((p) => (
                  <Link key={p.id} href={hrefRanking(jogo.id, p.id)} aria-current={p.id === periodo ? "page" : undefined}>
                    {p.rotulo}
                  </Link>
                ))}
              </nav>
            </div>
            <TabelaRanking jogo={jogo} linhas={linhas} />
            <p className="meta">
              {jogo.modo}. Variações {info.texto}. Fonte prevista: {jogo.fonte}. Coleta de exemplo em{" "}
              {dataHora(dataDaColeta(jogo.id))} (horário de Brasília). ✔ = nacionalidade verificada.
            </p>
            <div className="acoes">
              <Link className="btn forte" href={`/cartoes?jogo=${jogo.id}&periodo=${periodo}`}>
                Gerar cartões deste ranking
              </Link>
            </div>
          </div>
          <Destaques destaques={destaques} jogoId={jogo.id} />
        </div>
      </main>
    </>
  );
}
