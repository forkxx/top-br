import type { Metadata } from "next";
import { metadadosDaPagina } from "@/lib/compartilhar";
import Link from "@/components/LinkIntencao";
import type { CSSProperties } from "react";
import { Avatar } from "@/components/Avatar";
import { Cabecalho } from "@/components/Cabecalho";
import { ChipJogo } from "@/components/ChipJogo";
import { estiloDoJogo, hrefRanking } from "@/components/PaginaRanking";
import { racaAvatar } from "@/lib/faccoes";
import { dataHora, diaMes } from "@/lib/formato";
import { textoJanela } from "@/lib/janela";
import { buscarJogo } from "@/lib/jogos";
import { mundialGeral } from "@/lib/mundial";

export const metadata: Metadata = metadadosDaPagina({
  titulo: "Brasil no ranking mundial",
  descricao: "Onde os brasileiros aparecem no ranking mundial de Warcraft III, Age of Mythology, Age of Empires II, Age of Empires IV e StarCraft II.",
  caminho: "/mundial/",
});

function Variacao({ v }: { v: number | null }) {
  if (v === null) return <span className="var same" title="Sem histórico de 7 dias">–</span>;
  if (v > 0) return <span className="var up" aria-label={`subiu ${v} no mundo`}>▲ {v}</span>;
  if (v < 0) return <span className="var down" aria-label={`caiu ${-v} no mundo`}>▼ {-v}</span>;
  return <span className="var same">–</span>;
}

export default function Page() {
  const jogos = mundialGeral();
  const com = jogos.filter((j) => j.temPosicao);
  const sem = jogos.filter((j) => !j.temPosicao);
  // Escala única das barras: a maior faixa entre todos os jogos.
  const maiorFaixa = Math.max(1, ...com.flatMap((m) => m.faixas.map((f) => f.total)));
  // O brasileiro mais bem colocado no mundo em cada jogo, do melhor para o pior.
  const melhores = com
    .filter((m) => m.linhas.length)
    .map((m) => ({ m, jogo: buscarJogo(m.jogoId)!, l: m.linhas[0] }))
    .sort((a, b) => a.l.mundial - b.l.mundial);
  return (
    <>
      <Cabecalho
        titulo="Brasil no ranking mundial"
        lead="Onde os brasileiros aparecem no ranking mundial de cada jogo, pela posição que a fonte informa na coleta mais recente."
      />
      <main>
        <section className="band superficie" aria-labelledby="resumo-mundial">
          <div className="wrap">
            <h2 id="resumo-mundial">Brasileiros nos tops mundiais</h2>
            <p className="meta intro">O brasileiro mais bem colocado no mundo em cada jogo e quantos estão em cada faixa do ranking mundial agora.</p>
            {melhores.length ? (
              <ol className="mundo-melhores" aria-label="Melhor brasileiro de cada jogo no ranking mundial">
                {melhores.map(({ jogo, l }, i) => (
                  <li key={jogo.id} className={i === 0 ? "ouro" : undefined} style={estiloDoJogo(jogo)}>
                    <ChipJogo jogo={jogo} comCor />
                    <b className="mundo-melhor-pos">
                      {jogo.posicaoMundialEstimada ? "~" : ""}#{l.mundial}
                      <small> no mundo</small>
                    </b>
                    <Link href={`/jogador/${l.linha.slug}#${jogo.id}`} className="mundo-melhor-nick">
                      {l.linha.nick}
                    </Link>
                    <span className="meta">
                      {l.linha.elo} {jogo.rating}
                    </span>
                  </li>
                ))}
              </ol>
            ) : null}
            <div className="mundo-resumo">
              {com.map((m) => {
                const jogo = buscarJogo(m.jogoId)!;
                return (
                  <a key={m.jogoId} className="mundo-resumo-jogo" href={`#mundo-${m.jogoId}`} style={estiloDoJogo(jogo)}>
                    <ChipJogo jogo={jogo} comCor />
                    {/* Barras na mesma escala para todos os jogos. */}
                    <dl className="mundo-faixas">
                      {m.faixas.map((f) => (
                        <div key={f.ate}>
                          <dt>Top {f.ate}</dt>
                          <span className="mundo-barra" aria-hidden="true">
                            <i style={{ width: `${f.total ? Math.max(3, (f.total / maiorFaixa) * 100) : 0}%` }} />
                          </span>
                          <dd className="num">{f.total}</dd>
                        </div>
                      ))}
                    </dl>
                  </a>
                );
              })}
            </div>
            {sem.length ? (
              <p className="meta" style={{ marginTop: 14 }}>
                Fora desta página: {sem.map((m) => buscarJogo(m.jogoId)!.nome).join(", ")}. {sem.map((m) => m.nota).join(" ")}
              </p>
            ) : null}
          </div>
        </section>
        {com.map((m) => {
          const jogo = buscarJogo(m.jogoId)!;
          // Sem histórico de 7 dias para ninguém, a coluna só teria traços: fica de fora.
          const comVariacao = m.linhas.some((x) => x.variacao7d !== null);
          return (
            <section key={m.jogoId} id={`mundo-${m.jogoId}`} className="band mundo-jogo" style={estiloDoJogo(jogo)} aria-labelledby={`mt-${m.jogoId}`}>
              <div className="wrap">
                <h2 id={`mt-${m.jogoId}`} className="mundo-titulo">
                  <ChipJogo jogo={jogo} comCor /> {jogo.nome}
                </h2>
                <p className="meta intro">
                  Os {m.linhas.length} brasileiros mais bem colocados no mundo. {comVariacao ? `Variação: posições mundiais ganhas ou perdidas ${m.janela?.parcial ? textoJanela("7d", m.janela, "") : "em 7 dias"}.` : "A variação de 7 dias aparece quando o histórico de coletas cobrir o período."}
                </p>
                <div className="tabela-card">
                  <table className="mundo-tabela">
                    <thead>
                      <tr>
                        <th>Mundo</th>
                        <th>Jogador</th>
                        <th className="num">BR</th>
                        <th className="num">{jogo.rating}</th>
                        {comVariacao ? (
                          <th className="num" title={`Posições mundiais ganhas ou perdidas ${m.janela?.parcial ? `desde ${diaMes(new Date(m.janela.desde))}` : "em 7 dias"}`}>
                            ±POS <small className="th-periodo">{m.janela?.parcial ? `desde ${diaMes(new Date(m.janela.desde))}` : "7 dias"}</small>
                          </th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody>
                      {m.linhas.map(({ linha: l, mundial, variacao7d }, i) => (
                        <tr key={l.id} className="entrada" style={{ "--i": i } as CSSProperties}>
                          <td className="pos">{jogo.posicaoMundialEstimada ? "~" : ""}#{mundial}</td>
                          <td className="mundo-col-nick">
                            <span className="mundo-nick">
                              <Avatar nome={l.nick} fotoUrl={l.fotoUrl} uf={l.uf} tamanho={30} raca={racaAvatar(jogo.id, l)} />
                              <Link href={`/jogador/${l.slug}#${jogo.id}`} title={l.nick}>
                                {l.nick}
                              </Link>
                            </span>
                          </td>
                          <td className="num mundo-br">#{l.posicao}</td>
                          <td className="num">{l.elo}</td>
                          {comVariacao ? (
                            <td className="num">
                              <Variacao v={variacao7d} />
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="meta">
                  {m.nota}
                  {m.coletadoEm ? ` Coleta de ${dataHora(new Date(m.coletadoEm))}.` : ""}{" "}
                  <Link href={hrefRanking(jogo.id)}>Ranking BR de {jogo.sigla}</Link>
                </p>
              </div>
            </section>
          );
        })}
      </main>
    </>
  );
}
