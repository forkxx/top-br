import Link from "next/link";
import type { CSSProperties } from "react";
import { Avatar } from "@/components/Avatar";
import { AtualizadoHa } from "@/components/AtualizadoHa";
import { Cabecalho } from "@/components/Cabecalho";
import { CartaoDestaque, itensDestaque, type ItemDestaque } from "@/components/Destaques";
import { estiloDoJogo, hrefRanking } from "@/components/PaginaRanking";
import { SeletorJogo } from "@/components/SeletorJogo";
import { Sparkline } from "@/components/Sparkline";
import { VariacaoPosicao } from "@/components/Variacao";
import { racaAvatar } from "@/lib/faccoes";
import { comSeta } from "@/lib/formato";
import { JOGOS, buscarJogo, infoPeriodo, rotuloRating } from "@/lib/jogos";
import { dataDaColeta, destaquesGerais, rankingVisivel } from "@/lib/ranking";
import { ChipJogo } from "@/components/ChipJogo";
import { FaixaMudancas } from "@/components/FaixaMudancas";
import { mudancasGerais } from "@/lib/mudancas";
import { PainelHoje } from "@/components/PainelHoje";

export default function Inicio() {
  const semana = infoPeriodo("7d");
  const porJogo = JOGOS.map((jogo) => ({ jogo, linhas: rankingVisivel(jogo.id, "7d") }));
  const geral = destaquesGerais("7d");
  const datas = JOGOS.map((j) => dataDaColeta(j.id)?.getTime() ?? 0).filter(Boolean);
  const coleta = datas.length ? new Date(Math.max(...datas)) : null;
  const semDados = porJogo.every(({ linhas }) => linhas.length === 0 || linhas[0].semHistorico);
  const vazioSemana = (texto: string) => (semDados ? "Sem dados ainda para a semana" : texto);
  const itensGerais: ItemDestaque[] = [
    {
      tipo: "alta",
      titulo: "Maior subida",
      linha: geral.maiorAlta,
      valor: geral.maiorAlta ? `▲ ${geral.maiorAlta.variacaoPosicao}` : "",
      texto: geral.maiorAlta ? `posições na semana, agora #${geral.maiorAlta.posicao}` : "",
      vazio: vazioSemana("Ninguém subiu na semana"),
    },
    {
      tipo: "queda",
      titulo: "Maior queda",
      linha: geral.maiorQueda,
      valor: geral.maiorQueda ? `▼ ${-geral.maiorQueda.variacaoPosicao}` : "",
      texto: geral.maiorQueda ? `posições na semana, agora #${geral.maiorQueda.posicao}` : "",
      vazio: vazioSemana("Ninguém caiu na semana"),
    },
    {
      tipo: "elo",
      // Mistura jogos: o rótulo segue o jogo de quem ganhou (MMR no WC3 e no SC2, ELO nos demais).
      titulo: geral.maisElo ? `Mais ${rotuloRating(geral.maisElo.jogoId)} ganho` : "Mais pontos ganhos",
      linha: geral.maisElo,
      valor: geral.maisElo ? comSeta(geral.maisElo.variacaoElo) : "",
      texto: geral.maisElo ? `de ${rotuloRating(geral.maisElo.jogoId)} na semana, agora com ${geral.maisElo.elo}` : "",
      vazio: vazioSemana("Ninguém ganhou pontos na semana"),
    },
    ...geral.estreantes.slice(0, 3).map(
      (l): ItemDestaque => ({ tipo: "novo", titulo: "Novo no top", linha: l, valor: `#${l.posicao}`, texto: "na estreia", vazio: "" }),
    ),
  ];

  return (
    <>
      <Cabecalho
        titulo="Os melhores brasileiros do RTS"
        lead="Ranking dos jogadores brasileiros de Warcraft III, Age of Mythology, Age of Empires II, Age of Empires IV e StarCraft II, com quem subiu, quem caiu e cartões prontos para postar."
      >
        <SeletorJogo href={(id) => hrefRanking(id)} />
        {coleta ? <AtualizadoHa iso={coleta.toISOString()} /> : null}
      </Cabecalho>
      <FaixaMudancas mudancas={mudancasGerais()} comJogo />
      <main>
        <PainelHoje />
        <section className="band" aria-labelledby="semana">
          <div className="wrap">
            <h2 id="semana">Destaques da semana</h2>
            <p className="meta intro">Somando os quatro jogos, {semana.texto}.</p>
            <div className="pauta">
              {itensGerais.map((item, i) => {
                const j = item.linha ? buscarJogo(item.linha.jogoId)! : undefined;
                return <CartaoDestaque key={i} item={item} jogo={j} indice={i} />;
              })}
            </div>
          </div>
        </section>
        <section className="band superficie" aria-labelledby="top5">
          <div className="wrap">
            <h2 id="top5">Top 5 de cada jogo</h2>
            <p className="meta intro">Setas e mini gráficos mostram a semana.</p>
            <div className="grade-jogos">
              {porJogo.map(({ jogo, linhas }, i) => (
                <article className="cartao-jogo entrada" key={jogo.id} style={{ ...estiloDoJogo(jogo), "--i": i } as CSSProperties}>
                  <div>
                    <ChipJogo jogo={jogo} />
                    <h3>{jogo.nome}</h3>
                  </div>
                  {linhas.length === 0 ? <p className="meta">Sem dados ainda: a primeira coleta deste jogo não deu certo.</p> : null}
                  <ol>
                    {linhas.slice(0, 5).map((l) => (
                      <li key={l.id} className={l.posicao === 1 ? "linha-lider" : undefined}>
                        <b>{l.posicao}</b>
                        <Avatar nome={l.nick} fotoUrl={l.fotoUrl} tamanho={28} posicao={l.posicao} raca={racaAvatar(jogo.id, l)} />
                        <span className="cj-nick">
                          <Link href={`/jogador/${l.slug}#${jogo.id}`}>{l.nick}</Link>
                        </span>
                        <Sparkline pontos={l.serie} largura={48} altura={18} rotulo={jogo.rating} />
                        <span className="cj-elo num">{l.elo}</span>
                        <VariacaoPosicao linha={l} />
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
            <h2 id="pauta">Destaques da semana por jogo</h2>
            <p className="meta intro">Prontos para virar post.</p>
            {porJogo.map(({ jogo, linhas }) => (
              <div key={jogo.id} className="pauta-jogo" style={estiloDoJogo(jogo)}>
                <h3>
                  <ChipJogo jogo={jogo} /> {jogo.nome}
                </h3>
                <div className="pauta">
                  {itensDestaque(linhas, semana.naJanela).map((item, i) => (
                    <CartaoDestaque key={item.tipo} item={item} indice={i} />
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
