import type { CSSProperties } from "react";
import { PERIODOS, PERIODO_PADRAO } from "@/lib/jogos";
import { dataDaColeta, rankingPorPeriodo, totalRastreado } from "@/lib/ranking";
import type { Jogo, JogoId, Periodo } from "@/lib/tipos";
import { AtualizadoHa } from "./AtualizadoHa";
import { Cabecalho } from "./Cabecalho";
import { RankingInterativo } from "./RankingInterativo";
import { SeletorJogo } from "./SeletorJogo";

export function hrefRanking(jogoId: JogoId, periodo: Periodo = PERIODO_PADRAO) {
  return periodo === PERIODO_PADRAO ? `/ranking/${jogoId}/` : `/ranking/${jogoId}/${periodo}/`;
}

/** Variáveis CSS com a cor de identidade do jogo. */
export function estiloDoJogo(jogo: Jogo): CSSProperties {
  return { "--jogo": jogo.cor, "--jogo-texto": jogo.corTexto } as CSSProperties;
}

export function PaginaRanking({ jogo, periodo }: { jogo: Jogo; periodo: Periodo }) {
  const dados = rankingPorPeriodo(jogo.id);
  const lider = dados[periodo][0];
  const coleta = dataDaColeta(jogo.id);
  return (
    <div className="tema-jogo" style={estiloDoJogo(jogo)}>
      <Cabecalho
        titulo={`Os melhores brasileiros de ${jogo.nome}`}
        lead={`${jogo.modo}. Ranking dos jogadores brasileiros por ELO, com quem subiu, quem caiu e cartões prontos para postar.`}
      >
        <SeletorJogo ativo={jogo.id} href={(id) => hrefRanking(id, periodo)} />
        <dl className="numeros">
          <div>
            <dt>Líder BR</dt>
            <dd className="numeros-nick">{lider.nick}</dd>
          </div>
          <div>
            <dt>ELO do líder</dt>
            <dd className="num">{lider.elo}</dd>
          </div>
          <div>
            <dt>Brasileiros rastreados</dt>
            <dd className="num">{totalRastreado(jogo.id)}</dd>
          </div>
        </dl>
        <AtualizadoHa iso={coleta.toISOString()} />
      </Cabecalho>
      <main className="band" id="ranking">
        <RankingInterativo
          jogo={jogo}
          dados={dados}
          periodoInicial={periodo}
          periodos={PERIODOS.map((p) => ({ id: p.id, rotulo: p.rotulo, texto: p.texto, naJanela: p.naJanela, href: hrefRanking(jogo.id, p.id) }))}
        />
        <div className="wrap">
          <p className="meta">
            Fonte prevista: {jogo.fonte} (ainda não verificada). Dados fictícios. Coleta a cada 6 horas. ✔ = nacionalidade
            verificada. Estados (UF) também são fictícios.
          </p>
        </div>
      </main>
    </div>
  );
}
