import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { HORAS_ENTRE_COLETAS } from "@/lib/dados";
import { dataHora } from "@/lib/formato";
import { TOP_HOJE, resumoHoje, type ResumoHoje } from "@/lib/hoje";
import { JOGOS, buscarJogo } from "@/lib/jogos";
import type { JogoId } from "@/lib/tipos";
import { ChipJogo } from "./ChipJogo";
import { estiloDoJogo } from "./PaginaRanking";

function Nome({ slug, nick, jogoId }: { slug: string; nick: string; jogoId: JogoId }) {
  return <Link href={`/jogador/${slug}#${jogoId}`}>{nick}</Link>;
}

function Linha({ rotulo, classe, children }: { rotulo: string; classe: string; children: ReactNode }) {
  return (
    <div className={`hoje-linha ${classe}`}>
      <dt>{rotulo}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Quando o painel do jogo deve ter dados: 24 h depois da primeira coleta, com a folga da comparação. */
function previsao(primeira: string) {
  return new Date(new Date(primeira).getTime() + (24 - HORAS_ENTRE_COLETAS) * 3600_000);
}

function CartaoHoje({ r, comTitulo }: { r: ResumoHoje; comTitulo: boolean }) {
  const jogo = buscarJogo(r.jogoId)!;
  return (
    <article className="hoje-cartao" style={estiloDoJogo(jogo)}>
      {comTitulo ? (
        <h3 className="hoje-jogo">
          <ChipJogo jogo={jogo} comCor /> {jogo.nome}
        </h3>
      ) : null}
      {!r.temDados ? (
        <p className="hoje-vazio">
          {r.primeiraColeta
            ? `Ainda não há 24 horas de coletas para comparar: a primeira coleta deste jogo foi em ${dataHora(new Date(r.primeiraColeta))}. O resumo do dia aparece por volta de ${dataHora(previsao(r.primeiraColeta))}.`
            : "Sem dados ainda: a coleta deste jogo ainda não trouxe resultados."}
        </p>
      ) : (
        <dl className="hoje-lista">
          <Linha rotulo="Maior alta" classe="up">
            {r.maiorAlta ? (
              <>
                <Nome slug={r.maiorAlta.slug} nick={r.maiorAlta.nick} jogoId={r.jogoId} /> <b>▲ {r.maiorAlta.variacaoPosicao}</b>
                <span className="meta"> · agora #{r.maiorAlta.posicao}</span>
              </>
            ) : (
              <span className="meta">Ninguém subiu</span>
            )}
          </Linha>
          <Linha rotulo="Maior queda" classe="down">
            {r.maiorQueda ? (
              <>
                <Nome slug={r.maiorQueda.slug} nick={r.maiorQueda.nick} jogoId={r.jogoId} /> <b>▼ {-r.maiorQueda.variacaoPosicao}</b>
                <span className="meta"> · agora #{r.maiorQueda.posicao}</span>
              </>
            ) : (
              <span className="meta">Ninguém caiu</span>
            )}
          </Linha>
          <Linha rotulo={`Mais ${jogo.rating}`} classe="up">
            {r.maisElo ? (
              <>
                <Nome slug={r.maisElo.slug} nick={r.maisElo.nick} jogoId={r.jogoId} /> <b>+{r.maisElo.variacaoElo}</b>
                <span className="meta"> · agora {r.maisElo.elo}</span>
              </>
            ) : (
              <span className="meta">Ninguém ganhou {jogo.rating}</span>
            )}
          </Linha>
          <Linha rotulo={`Entraram no top ${TOP_HOJE}`} classe="novo">
            {r.entraram.length ? (
              r.entraram.map((l, i) => (
                <span key={l.id}>
                  {i ? ", " : ""}
                  <Nome slug={l.slug} nick={l.nick} jogoId={r.jogoId} /> <span className="meta">#{l.posicao}</span>
                </span>
              ))
            ) : (
              <span className="meta">Ninguém</span>
            )}
          </Linha>
          <Linha rotulo={`Saíram do top ${TOP_HOJE}`} classe="down">
            {r.sairam.length ? (
              r.sairam.map((s, i) => (
                <span key={s.slug}>
                  {i ? ", " : ""}
                  <Nome slug={s.slug} nick={s.nick} jogoId={r.jogoId} />{" "}
                  <span className="meta">
                    #{s.antes} → {s.agora === null ? "fora do ranking" : `#${s.agora}`}
                  </span>
                </span>
              ))
            ) : (
              <span className="meta">Ninguém</span>
            )}
          </Linha>
        </dl>
      )}
      {r.temDados && r.desde ? <p className="meta hoje-janela">Comparado com a coleta de {dataHora(new Date(r.desde))}.</p> : null}
    </article>
  );
}

/**
 * Painel "Hoje": o que mudou nas últimas 24 h. Na página principal mostra todos os jogos;
 * na página de um jogo, só aquele.
 */
export function PainelHoje({ jogoId }: { jogoId?: JogoId }) {
  const resumos = (jogoId ? [jogoId] : JOGOS.map((j) => j.id)).map(resumoHoje);
  return (
    <section className={`band hoje${jogoId ? " hoje-um" : " superficie"}`} aria-labelledby="hoje-titulo">
      <div className="wrap">
        <h2 id="hoje-titulo">Hoje</h2>
        <p className="meta intro">
          {jogoId ? "O que mudou no ranking nas últimas 24 horas." : "O que mudou no ranking de cada jogo nas últimas 24 horas."}
        </p>
        <div className="hoje-grade" style={{ "--n": resumos.length } as CSSProperties}>
          {resumos.map((r) => (
            <CartaoHoje key={r.jogoId} r={r} comTitulo={!jogoId} />
          ))}
        </div>
      </div>
    </section>
  );
}
