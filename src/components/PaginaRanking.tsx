import type { CSSProperties } from "react";
import { PERIODOS, PERIODO_PADRAO } from "@/lib/jogos";
import { fonteDoJogo } from "@/lib/dados";
import { dataDaColeta, rankingPorPeriodo, temHistorico, totalRastreado } from "@/lib/ranking";
import type { Jogo, JogoId, Periodo } from "@/lib/tipos";
import { AtualizadoHa } from "./AtualizadoHa";
import { Cabecalho } from "./Cabecalho";
import { RankingInterativo } from "./RankingInterativo";
import { SeletorJogo } from "./SeletorJogo";
import { IconeJogo } from "./IconeJogo";

export function hrefRanking(jogoId: JogoId, periodo: Periodo = PERIODO_PADRAO) {
  return periodo === PERIODO_PADRAO ? `/ranking/${jogoId}/` : `/ranking/${jogoId}/${periodo}/`;
}

/** Variáveis CSS com a cor de identidade do jogo. */
export function estiloDoJogo(jogo: Jogo): CSSProperties {
  return { "--jogo": jogo.cor, "--jogo-texto": jogo.corTexto } as CSSProperties;
}

export function PaginaRanking({ jogo, periodo }: { jogo: Jogo; periodo: Periodo }) {
  const dados = rankingPorPeriodo(jogo.id);
  const lider = dados[periodo][0] as (typeof dados)[Periodo][number] | undefined;
  const coleta = dataDaColeta(jogo.id);
  const fonte = fonteDoJogo(jogo.id) ?? jogo.fonte;
  const semHistorico = PERIODOS.filter((p) => !temHistorico(jogo.id, p.id)).map((p) => p.id);
  return (
    <div className="tema-jogo" style={estiloDoJogo(jogo)}>
      <Cabecalho
        titulo={`Os melhores brasileiros de ${jogo.nome}`}
        icone={<IconeJogo id={jogo.id} className="icone-titulo" />}
        lead={`${jogo.modo}. Ranking dos jogadores brasileiros por ELO, com quem subiu, quem caiu e cartões prontos para postar.`}
      >
        <SeletorJogo ativo={jogo.id} href={(id) => hrefRanking(id, periodo)} />
        <dl className="numeros">
          <div>
            <dt>Líder BR</dt>
            <dd className="numeros-nick">{lider?.nick ?? "–"}</dd>
          </div>
          <div>
            <dt>ELO do líder</dt>
            <dd className="num">{lider?.elo ?? "–"}</dd>
          </div>
          <div>
            <dt>Brasileiros rastreados</dt>
            <dd className="num">{totalRastreado(jogo.id)}</dd>
          </div>
        </dl>
        {coleta ? <AtualizadoHa iso={coleta.toISOString()} /> : null}
      </Cabecalho>
      <main className="band" id="ranking">
        {lider ? (
          <RankingInterativo
            jogo={jogo}
            dados={dados}
            periodoInicial={periodo}
            periodos={PERIODOS.map((p) => ({
              id: p.id,
              rotulo: p.rotulo,
              texto: p.texto,
              naJanela: p.naJanela,
              href: hrefRanking(jogo.id, p.id),
              semHistorico: semHistorico.includes(p.id),
            }))}
          />
        ) : (
          <div className="wrap">
            <h2>Sem dados ainda</h2>
            <p className="meta">A coleta de {jogo.nome} ainda não trouxe dados. O ranking aparece aqui assim que a fonte responder.</p>
          </div>
        )}
        <div className="wrap">
          <p className="meta">
            Dados: {fonte}. Coleta a cada 6 horas. Entram as contas com país BR no perfil da fonte e as da lista curada
            (✔). As variações começam a aparecer conforme o histórico de coletas cresce.
          </p>
        </div>
      </main>
    </div>
  );
}
