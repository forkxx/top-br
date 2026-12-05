import type { CSSProperties } from "react";
import { PERIODOS, PERIODO_PADRAO } from "@/lib/jogos";
import { TEXTO_RITMO, fonteDoJogo } from "@/lib/dados";
import { dataDaColeta, janelaDoPeriodo, TAMANHO_AMPLIADO, maisEloPorPeriodo, rankingPorPeriodo, temHistorico, totalRastreado } from "@/lib/ranking";
import { rotuloJanela, textoJanela } from "@/lib/janela";
import type { Jogo, JogoId, Periodo } from "@/lib/tipos";
import { mudancasDoJogo } from "@/lib/mudancas";
import { AtualizadoHa } from "./AtualizadoHa";
import { Contador } from "./Contador";
import { FaixaMudancas } from "./FaixaMudancas";
import { Cabecalho } from "./Cabecalho";
import { RankingInterativo } from "./RankingInterativo";
import { SeletorJogo } from "./SeletorJogo";
import { IconeJogo } from "./IconeJogo";
import { PainelHoje } from "./PainelHoje";

export function hrefRanking(jogoId: JogoId, periodo: Periodo = PERIODO_PADRAO) {
  return periodo === PERIODO_PADRAO ? `/ranking/${jogoId}/` : `/ranking/${jogoId}/${periodo}/`;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Variáveis CSS com a cor de identidade do jogo (e o ícone usado no fundo temático). */
export function estiloDoJogo(jogo: Jogo): CSSProperties {
  return {
    "--jogo": jogo.cor,
    "--jogo-texto": jogo.corTexto,
    "--jogo-icone": `url("${BASE}/icones/jogos/${jogo.id}.webp")`,
  } as CSSProperties;
}

export function PaginaRanking({ jogo, periodo }: { jogo: Jogo; periodo: Periodo }) {
  const dados = rankingPorPeriodo(jogo.id);
  const lider = dados[periodo][0] as (typeof dados)[Periodo][number] | undefined;
  const coleta = dataDaColeta(jogo.id);
  const fonte = fonteDoJogo(jogo.id) ?? jogo.fonte;
  const semHistorico = PERIODOS.filter((p) => !temHistorico(jogo.id, p.id)).map((p) => p.id);
  return (
    <div className="tema-jogo" data-jogo={jogo.id} style={estiloDoJogo(jogo)}>
      <Cabecalho
        titulo={`Os melhores brasileiros de ${jogo.nome}`}
        icone={<IconeJogo id={jogo.id} className="icone-titulo" />}
        lead={`${jogo.modo}. Ranking dos jogadores brasileiros por ${jogo.rating}, com quem subiu, quem caiu e cartões prontos para postar.`}
      >
        <SeletorJogo ativo={jogo.id} href={(id) => hrefRanking(id, periodo)} />
        <dl className="numeros">
          <div>
            <dt>Líder BR</dt>
            <dd className="numeros-nick">{lider?.nick ?? "–"}</dd>
          </div>
          <div>
            <dt>{jogo.rating} do líder</dt>
            <dd className="num">{lider ? <Contador valor={lider.elo} /> : "–"}</dd>
          </div>
          <div>
            <dt>Brasileiros rastreados</dt>
            <dd className="num">
              <Contador valor={totalRastreado(jogo.id)} />
            </dd>
          </div>
        </dl>
        {coleta ? <AtualizadoHa iso={coleta.toISOString()} rotulo={`Coleta do ${jogo.sigla}`} /> : null}
      </Cabecalho>
      <FaixaMudancas mudancas={mudancasDoJogo(jogo.id)} />
      <PainelHoje jogoId={jogo.id} />
      <main className="band fundo-jogo" id="ranking" data-jogo={jogo.id}>
        {lider ? (
          <RankingInterativo
            jogo={jogo}
            dados={dados}
            maisElo={maisEloPorPeriodo(jogo.id)}
            periodoInicial={periodo}
            totalAmpliado={Math.min(totalRastreado(jogo.id), TAMANHO_AMPLIADO)}
            periodos={PERIODOS.map((p) => ({
              id: p.id,
              rotulo: p.rotulo,
              texto: p.texto,
              naJanela: p.naJanela,
              href: hrefRanking(jogo.id, p.id),
              semHistorico: semHistorico.includes(p.id),
              ...(() => {
                // Semana e mês com histórico ainda curto: a legenda diz desde quando vale a comparação.
                const j = janelaDoPeriodo(jogo.id, p.id);
                return j?.parcial ? { textoReal: textoJanela(p.id, j, p.texto), rotuloReal: rotuloJanela(j)! } : {};
              })(),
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
            Dados: {fonte}. Coleta {TEXTO_RITMO}, junto com os outros jogos.{" "}
            {jogo.id === "sc2"
              ? "Entram os jogadores inscritos na ladder da CBSC2, com o maior MMR entre suas contas, e os da lista curada (✔)."
              : "Entram as contas com país BR no perfil da fonte e as da lista curada (✔)."}{" "}
            As variações começam a aparecer conforme o histórico de coletas cresce.
          </p>
        </div>
      </main>
    </div>
  );
}
