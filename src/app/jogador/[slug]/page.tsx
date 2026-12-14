import type { Metadata } from "next";
import Link from "@/components/LinkIntencao";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { Cabecalho } from "@/components/Cabecalho";
import { GraficoElo } from "@/components/GraficoElo";
import { estiloDoJogo, hrefRanking } from "@/components/PaginaRanking";
import { IconeRaca } from "@/components/SeloFaccao";
import { JOGADORES } from "@/lib/dados";
import { corDaFaccao, faccaoVisivel, racaAvatar } from "@/lib/faccoes";
import { diaMes, taxaVitoria } from "@/lib/formato";
import { VariacaoElo } from "@/components/Variacao";
import { buscarJogo } from "@/lib/jogos";
import { buscarJogadorPorSlug, contasDoJogador, perfilDaConta, rankingDoJogo } from "@/lib/ranking";
import { ChipJogo } from "@/components/ChipJogo";
import { CartaJogador } from "@/components/CartaJogador";
import { Contador } from "@/components/Contador";
import { GerarCartaoPerfil } from "@/components/CartaoGerado";
import { LinksExternos } from "@/components/LinksExternos";
import { metadadosDaPagina, urlAbsoluta } from "@/lib/compartilhar";
import { linhaDaImagemLink } from "@/lib/imagem-jogador";
import { taxaVitoria as taxa } from "@/lib/formato";
import { linksDaConta } from "@/lib/perfis-externos";
import { linhaDoTempo } from "@/lib/linha-tempo";
import { LinhaDoTempo } from "@/components/LinhaDoTempo";
import { CompartilharPerfil } from "@/components/CompartilharPerfil";
import { Confrontos } from "@/components/Confrontos";
import { ALCANCE_DA_FONTE, confrontosDaConta } from "@/lib/partidas";

export function generateStaticParams() {
  const todos = JOGADORES.filter((j) => contasDoJogador(j.id).length > 0).map((j) => ({ slug: j.slug }));
  // Nos jobs que só desenham cartões (.github/workflows/pages.yml), as 3.674 páginas de jogador não
  // são usadas: o site final reaproveita as da etapa rápida. Uma fica, porque o export estático não
  // aceita rota dinâmica sem nenhuma página (auditoria da publicação, ciclo 20).
  return process.env.CARTOES_SO === "1" ? todos.slice(0, 1) : todos;
}

export async function generateMetadata({ params }: PageProps<"/jogador/[slug]">): Promise<Metadata> {
  const jogador = buscarJogadorPorSlug((await params).slug);
  if (!jogador) return {};
  const contas = contasDoJogador(jogador.id);
  // Melhor posição atual no Brasil entre os jogos do jogador (dados da coleta mais recente).
  const posicoes = contas
    .map((c) => ({ jogo: buscarJogo(c.jogoId)!, posicao: perfilDaConta(c).atual?.posicaoBR }))
    .filter((p): p is { jogo: NonNullable<ReturnType<typeof buscarJogo>>; posicao: number } => typeof p.posicao === "number" && p.posicao > 0)
    .sort((a, b) => a.posicao - b.posicao);
  const nomes = [...new Set(contas.map((c) => buscarJogo(c.jogoId)!.nome))];
  const destaque = posicoes[0] ? `${posicoes[0].posicao}º do Brasil em ${posicoes[0].jogo.nome}. ` : "";
  // Top 100 de algum jogo: prévia do link com a imagem do próprio jogador e os números no texto.
  const img = linhaDaImagemLink(jogador.slug);
  const a = img?.linha.atual;
  const extras = img && a
    ? {
        urlImagem: urlAbsoluta(`/cartoes/link/${jogador.slug}.png`),
        altImagem: `${jogador.nick}, #${a.posicaoBR} do Brasil em ${img.jogo.nome}`,
        tituloCompartilhar: `${jogador.nick} é #${a.posicaoBR} do Brasil no ${img.jogo.sigla}`,
        descricao: [
          `${a.elo} de ${img.jogo.rating}`,
          a.posicaoMundial ? `${img.jogo.posicaoMundialEstimada ? "~" : ""}#${a.posicaoMundial} no mundo` : null,
          a.vitorias + a.derrotas > 0 ? `${taxa(a.vitorias, a.derrotas)}% de vitórias` : null,
        ]
          .filter(Boolean)
          .join(" · ") + `. Perfil de ${jogador.nick} no Top BR, o ranking dos brasileiros do RTS.`,
      }
    : {};
  return metadadosDaPagina({
    titulo: jogador.nick,
    descricao: `${destaque}Perfil de ${jogador.nick} no Top BR: posição no ranking brasileiro, evolução de ${nomes.length === 1 && contas[0] ? buscarJogo(contas[0].jogoId)!.rating : "ELO/MMR"} e histórico em ${nomes.join(", ")}.`,
    caminho: `/jogador/${jogador.slug}/`,
    jogo: posicoes[0]?.jogo.id ?? contas[0]?.jogoId,
    tipo: "profile",
    ...extras,
  });
}

export default async function Page({ params }: PageProps<"/jogador/[slug]">) {
  const jogador = buscarJogadorPorSlug((await params).slug);
  if (!jogador) notFound();
  const contas = contasDoJogador(jogador.id);
  if (contas.length === 0) notFound();
  const perfis = contas.map(perfilDaConta);
  const posicoesPorJogo = perfis
    .map((p) => ({ jogo: buscarJogo(p.conta.jogoId)!, posicao: p.atual?.posicaoBR && p.atual.posicaoBR > 0 ? p.atual.posicaoBR : null }))
    .sort((a, b) => (a.posicao ?? 1e9) - (b.posicao ?? 1e9));
  const fontes = [...new Set(contas.map((c) => buscarJogo(c.jogoId)!.fonte))];
  const melhor = posicoesPorJogo[0];
  const textoCompartilhar = melhor?.posicao
    ? `${jogador.nick} é #${melhor.posicao} do Brasil no ${melhor.jogo.nome}`
    : `${jogador.nick} no Top BR, o ranking dos brasileiros do RTS`;
  // Moldura do avatar pela melhor posição atual no Brasil entre os jogos do jogador.
  const posicoes = perfis.map((p) => p.atual?.posicaoBR).filter((n): n is number => typeof n === "number" && n > 0);
  const melhorPosicao = posicoes.length ? Math.min(...posicoes) : null;
  // Sem foto e só com conta no SC2: o avatar mostra a raça da conta, no lugar do "?".
  const racaDoAvatar =
    contas.length === 1 ? racaAvatar(contas[0].jogoId, { faccao: faccaoVisivel(contas[0].jogoId, contas[0].faccaoPrincipal), fotoUrl: jogador.fotoUrl }) : null;
  // Os cartões de jogador (gerados no navegador) saem para quem está no ranking (top 100) de cada jogo.
  const comCarta = new Set(
    contas.filter((c) => rankingDoJogo(c.jogoId, "7d").some((l) => l.conta.id === c.id)).map((c) => `${c.jogoId}|${jogador.slug}`),
  );

  return (
    <>
      <Cabecalho
        titulo={jogador.nick}
        icone={<Avatar nome={jogador.nick} fotoUrl={jogador.fotoUrl} uf={jogador.uf} tamanho={72} posicao={melhorPosicao} raca={racaDoAvatar} />}
      >
        <div className="ph ph-perfil">
          {/* Selos: país, de onde veio a confirmação e a posição no Brasil em cada jogo. */}
          <ul className="selos-perfil" aria-label="Sobre o jogador">
            <li className="selo-pais">🇧🇷 Brasil{jogador.uf ? ` · ${jogador.uf}` : ""}</li>
            <li className="selo-fonte">
              ✓{" "}
              {jogador.verificado
                ? "na lista curada do Top BR"
                : contas.every((c) => c.idExterno.startsWith("cbsc2-"))
                  ? "inscrito na ladder da CBSC2"
                  : `país confirmado ${fontes.length === 1 ? `na ${fontes[0]}` : "nas fontes"}`}
            </li>
            {posicoesPorJogo.map((pj) => (
              <li key={pj.jogo.id} className="selo-posicao">
                {pj.posicao ? `#${pj.posicao} do Brasil no ${pj.jogo.sigla}` : `${pj.jogo.sigla} · fora do top`}
              </li>
            ))}
          </ul>
          <CompartilharPerfil titulo={`${jogador.nick} · Top BR`} texto={textoCompartilhar} />
        </div>
      </Cabecalho>
      <main>
        {perfis.map((p) => {
          const jogo = buscarJogo(p.conta.jogoId)!;
          const a = p.atual;
          const tempo = linhaDoTempo(p.conta);
          return (
            <section
              className="band conta fundo-jogo"
              id={jogo.id}
              key={p.conta.id}
              aria-labelledby={`t-${jogo.id}`}
              style={estiloDoJogo(jogo)}
            >
              <div className="wrap">
                <div className="conta-titulo">
                  <h2 id={`t-${jogo.id}`}>
                    <ChipJogo jogo={jogo} /> {jogo.nome}
                  </h2>
                  <span className="meta conta-meta">
                    {faccaoVisivel(jogo.id, p.conta.faccaoPrincipal) ? (
                      <span className="conta-raca">
                        <IconeRaca
                          jogoId={jogo.id}
                          nome={p.conta.faccaoPrincipal}
                          cor={corDaFaccao(jogo.id, p.conta.faccaoPrincipal)}
                          rotulo={jogo.rotuloFaccao}
                        />
                        <span aria-hidden="true">{p.conta.faccaoPrincipal} ·</span>
                      </span>
                    ) : null}
                    {jogo.modo}
                    {/* O id da CBSC2 é um código interno da plataforma: não ajuda ninguém a achar a conta. */}
                    {p.conta.idExterno.startsWith("cbsc2-") ? " · ladder da CBSC2" : ` · conta ${p.conta.idExterno}`}
                  </span>
                </div>
                {a ? (
                  <div className="stats">
                    {(
                      [
                        [a.elo, "", "", `${jogo.rating} atual`],
                        [a.posicaoBR, "#", "", "Posição no Brasil"],
                        [p.melhorPosicao, "#", "", "Melhor posição BR"],
                        [p.picoElo, "", "", `Pico de ${jogo.rating}`],
                        [a.posicaoMundial, jogo.posicaoMundialEstimada ? "~#" : "#", "", jogo.posicaoMundialEstimada ? "Posição mundial (estimada)" : "Posição mundial"],
                        a.vitorias + a.derrotas > 0
                          ? [taxaVitoria(a.vitorias, a.derrotas), "", "%", `${a.vitorias} V · ${a.derrotas} D`]
                          : [null, "", "", "Vitórias e derrotas (a fonte não informa)"],
                      ] as [number | null, string, string, string][]
                    ).map(([valor, prefixo, sufixo, rotulo]) => (
                      <div className="stat" key={rotulo}>
                        <b>{valor === null ? "–" : <Contador valor={valor} prefixo={prefixo} sufixo={sufixo} />}</b>
                        <span>{rotulo}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
                {a?.outrasRacas?.length && faccaoVisivel(jogo.id, p.conta.faccaoPrincipal) ? (
                  <div className="racas">
                    <h3 className="racas-titulo">
                      Raças que joga <span className="meta">· cada raça tem o próprio {jogo.rating}; contam as com 5 partidas ou mais</span>
                    </h3>
                    <ul className="racas-lista">
                      {[
                        { faccao: p.conta.faccaoPrincipal, elo: a.elo, vitorias: a.vitorias, derrotas: a.derrotas, principal: true },
                        ...a.outrasRacas.map((r) => ({ ...r, principal: false })),
                      ].map((r) => (
                        <li
                          key={r.faccao}
                          className={r.principal ? "raca-item principal" : "raca-item"}
                          style={{ "--cf": corDaFaccao(jogo.id, r.faccao) } as React.CSSProperties}
                        >
                          <IconeRaca jogoId={jogo.id} nome={r.faccao} cor={corDaFaccao(jogo.id, r.faccao)} rotulo={jogo.rotuloFaccao} />
                          <span className="raca-info">
                            <span className="raca-nome">
                              {r.faccao}
                              {r.principal ? <small className="raca-tag">Principal</small> : null}
                            </span>
                            <span className="raca-vd">
                              {r.vitorias} V · {r.derrotas} D
                              {r.vitorias + r.derrotas > 0 ? ` · ${taxaVitoria(r.vitorias, r.derrotas)}%` : ""}
                            </span>
                          </span>
                          <b className="raca-elo">
                            {r.elo}
                            <small>{jogo.rating}</small>
                          </b>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <div className="pgrid">
                  <div>
                    <h3 style={{ marginBottom: 10 }}>
                      {jogo.rating} {p.historicoDesde ? `desde ${diaMes(new Date(p.historicoDesde))}` : "nos últimos 30 dias"}
                      {p.variacao30d !== null ? (
                        <span className="var-titulo">
                          <VariacaoElo valor={p.variacao30d} rotulo={jogo.rating} />
                        </span>
                      ) : null}
                    </h3>
                    <div className="fig">
                      <GraficoElo
                        pontos={p.historico.map((h) => h.elo)}
                        rotulo={jogo.rating}
                        inicio={p.historicoDesde ? diaMes(new Date(p.historicoDesde)) : null}
                      />
                    </div>
                  </div>
                  {a ? (
                    <div className="pcarta">
                      <CartaJogador
                        jogo={jogo}
                        nick={p.conta.nickNoJogo}
                        fotoUrl={jogador.fotoUrl}
                        faccao={faccaoVisivel(jogo.id, p.conta.faccaoPrincipal)}
                        corFaccao={corDaFaccao(jogo.id, p.conta.faccaoPrincipal)}
                        atual={a}
                        variacao24h={p.variacao24h}
                        faccaoRetrato={p.conta.faccaoPrincipal}
                      />
                      {comCarta.has(`${jogo.id}|${jogador.slug}`) ? (
                        <div className="acoes carta-acoes">
                          <GerarCartaoPerfil
                            jogo={jogo.id}
                            slug={jogador.slug}
                            modelo="carta"
                            rotulo="Baixar carta (PNG)"
                            arquivo={`topbr-carta-${jogo.id}-${jogador.slug}.png`}
                          />
                          <Link className="btn" href={`/cartoes?jogo=${jogo.id}&modelo=carta&jogador=${jogador.slug}`}>
                            Abrir no estúdio
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
                <LinhaDoTempo marcos={tempo.marcos} desde={tempo.desde} rotulo={jogo.rating} />
                <Confrontos dados={confrontosDaConta(p.conta)} rotulo={jogo.rating} alcance={ALCANCE_DA_FONTE[jogo.id]} />
                <div className="acoes">
                  <Link className="btn" href={hrefRanking(jogo.id)}>
                    Ranking de {jogo.sigla}
                  </Link>
                  <LinksExternos links={linksDaConta(p.conta)} />
                </div>
              </div>
            </section>
          );
        })}
      </main>
    </>
  );
}
