import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { Cabecalho } from "@/components/Cabecalho";
import { GraficoElo } from "@/components/GraficoElo";
import { estiloDoJogo, hrefRanking } from "@/components/PaginaRanking";
import { SeloFaccao } from "@/components/SeloFaccao";
import { JOGADORES } from "@/lib/dados-ficticios";
import { corDaFaccao } from "@/lib/faccoes";
import { comSinal, taxaVitoria } from "@/lib/formato";
import { buscarJogo } from "@/lib/jogos";
import { buscarJogadorPorSlug, contasDoJogador, perfilDaConta } from "@/lib/ranking";

export function generateStaticParams() {
  return JOGADORES.filter((j) => contasDoJogador(j.id).length > 0).map((j) => ({ slug: j.slug }));
}

export async function generateMetadata({ params }: PageProps<"/jogador/[slug]">): Promise<Metadata> {
  const jogador = buscarJogadorPorSlug((await params).slug);
  return jogador ? { title: jogador.nick } : {};
}

export default async function Page({ params }: PageProps<"/jogador/[slug]">) {
  const jogador = buscarJogadorPorSlug((await params).slug);
  if (!jogador) notFound();
  const contas = contasDoJogador(jogador.id);
  if (contas.length === 0) notFound();
  const perfis = contas.map(perfilDaConta);
  const nomes = contas.map((c) => buscarJogo(c.jogoId)!.nome);

  return (
    <>
      <Cabecalho titulo={jogador.nick}>
        <div className="ph" style={{ marginBottom: 0 }}>
          <Avatar nome={jogador.nick} fotoUrl={jogador.fotoUrl} uf={jogador.uf} tamanho={72} />
          <p className="lead" style={{ margin: 0 }}>
            Brasil · {jogador.uf}
            {jogador.verificado ? " · nacionalidade verificada" : " · nacionalidade não verificada"} · joga{" "}
            {nomes.join(", ")} · perfil fictício
          </p>
        </div>
      </Cabecalho>
      <main>
        {perfis.map((p) => {
          const jogo = buscarJogo(p.conta.jogoId)!;
          const a = p.atual;
          return (
            <section
              className="band conta"
              id={jogo.id}
              key={p.conta.id}
              aria-labelledby={`t-${jogo.id}`}
              style={estiloDoJogo(jogo)}
            >
              <div className="wrap">
                <div className="conta-titulo">
                  <h2 id={`t-${jogo.id}`}>
                    <span className="chip-jogo">{jogo.sigla}</span> {jogo.nome}
                  </h2>
                  <span className="meta conta-meta">
                    <SeloFaccao
                      nome={p.conta.faccaoPrincipal}
                      cor={corDaFaccao(jogo.id, p.conta.faccaoPrincipal)}
                      rotulo={jogo.rotuloFaccao}
                    />
                    {jogo.modo} · conta {p.conta.idExterno}
                  </span>
                </div>
                {a ? (
                  <div className="stats">
                    {[
                      [a.elo, "ELO atual"],
                      [`#${a.posicaoBR}`, "Posição no Brasil"],
                      [`#${p.melhorPosicao}`, "Melhor posição BR"],
                      [p.picoElo, "Pico de ELO"],
                      [`#${a.posicaoMundial}`, "Posição mundial"],
                      [`${taxaVitoria(a.vitorias, a.derrotas)}%`, `${a.vitorias} V · ${a.derrotas} D`],
                    ].map(([valor, rotulo]) => (
                      <div className="stat" key={String(rotulo)}>
                        <b>{valor}</b>
                        <span>{rotulo}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="pgrid">
                  <div>
                    <h3 style={{ marginBottom: 10 }}>
                      ELO nos últimos 30 dias
                      {p.variacao30d !== null ? (
                        <span className={p.variacao30d >= 0 ? "up" : "down"} style={{ fontSize: 18, marginLeft: 8 }}>
                          {comSinal(p.variacao30d)}
                        </span>
                      ) : null}
                    </h3>
                    <div className="fig">
                      <GraficoElo pontos={p.historico.map((h) => h.elo)} />
                    </div>
                  </div>
                  <div>
                    <h3 style={{ marginBottom: 6 }}>Últimas partidas</h3>
                    <ul className="matches">
                      {p.partidas.map((m, i) => (
                        <li key={i}>
                          <span className={`res ${m.vitoria ? "v" : "d"}`} aria-label={m.vitoria ? "vitória" : "derrota"}>
                            {m.vitoria ? "V" : "D"}
                          </span>
                          <span>
                            vs {m.adversario}
                            <br />
                            <span className="meta">
                              {m.mapa} · há {m.horasAtras} h
                            </span>
                          </span>
                          <span className={m.vitoria ? "up" : "down"}>{comSinal(m.variacaoElo)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="acoes">
                  <Link className="btn" href={hrefRanking(jogo.id)}>
                    Ranking de {jogo.sigla}
                  </Link>
                  {a ? (
                    <Link className="btn forte" href={`/cartoes?jogo=${jogo.id}&periodo=7d&modelo=jogador&jogador=${jogador.slug}`}>
                      Cartão de destaque do jogador
                    </Link>
                  ) : null}
                </div>
              </div>
            </section>
          );
        })}
      </main>
    </>
  );
}
