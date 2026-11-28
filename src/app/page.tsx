import Link from "next/link";
import { Cabecalho } from "@/components/Cabecalho";
import { itensDestaque } from "@/components/Destaques";
import { hrefRanking } from "@/components/PaginaRanking";
import { SeletorJogo } from "@/components/SeletorJogo";
import { VariacaoPosicao } from "@/components/Variacao";
import { JOGOS } from "@/lib/jogos";
import { destaquesDoRanking, rankingDoJogo } from "@/lib/ranking";

export default function Inicio() {
  const porJogo = JOGOS.map((jogo) => {
    const linhas = rankingDoJogo(jogo.id, "7d");
    return { jogo, linhas, destaques: destaquesDoRanking(linhas) };
  });
  return (
    <>
      <Cabecalho
        titulo="Os melhores brasileiros do RTS"
        lead="Ranking dos jogadores brasileiros de Warcraft III, Age of Mythology, Age of Empires II e Age of Empires IV, com quem subiu, quem caiu e cartões prontos para postar."
      >
        <SeletorJogo href={(id) => hrefRanking(id)} />
      </Cabecalho>
      <main>
        <section className="band" aria-labelledby="top3">
          <div className="wrap">
            <h2 id="top3">Top 5 de cada jogo</h2>
            <p className="meta" style={{ fontSize: 15, margin: "6px 0 18px" }}>
              Setas mostram a variação de posição nos últimos 7 dias.
            </p>
            <div className="grade-jogos">
              {porJogo.map(({ jogo, linhas }) => (
                <article className="cartao-jogo" key={jogo.id}>
                  <div>
                    <div className="meta">{jogo.modo}</div>
                    <h3>{jogo.nome}</h3>
                  </div>
                  <ol>
                    {linhas.slice(0, 5).map((l) => (
                      <li key={l.conta.id}>
                        <b>{l.atual.posicaoBR}</b>
                        <span>
                          <Link href={`/jogador/${l.jogador.slug}#${jogo.id}`}>{l.conta.nickNoJogo}</Link>
                        </span>
                        <span>
                          {l.atual.elo} <VariacaoPosicao linha={l} />
                        </span>
                      </li>
                    ))}
                  </ol>
                  <div className="rodape-cartao">
                    <Link className="btn" href={hrefRanking(jogo.id)}>
                      Ver ranking completo
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="band cards" aria-labelledby="pauta">
          <div className="wrap">
            <h2 id="pauta">Pauta rápida da semana</h2>
            <p className="meta" style={{ fontSize: 15, margin: "6px 0 0" }}>
              Os destaques dos últimos 7 dias em cada jogo, prontos para virar post.
            </p>
            {porJogo.map(({ jogo, destaques }) => (
              <div key={jogo.id} style={{ marginTop: 24 }}>
                <h3>{jogo.nome}</h3>
                <div className="pauta">
                  {itensDestaque(destaques).map((item) => (
                    <div className="hl" key={item.titulo}>
                      <small>{item.titulo}</small>
                      {item.linha ? (
                        <>
                          <strong>
                            <Link href={`/jogador/${item.linha.jogador.slug}#${jogo.id}`}>
                              {item.linha.conta.nickNoJogo}
                            </Link>
                          </strong>
                          <p>{item.texto}</p>
                        </>
                      ) : (
                        <p>{item.vazio}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div className="acoes">
              <Link className="btn forte" href="/cartoes">
                Abrir o estúdio de cartões
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
