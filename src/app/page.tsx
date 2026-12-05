import Link from "@/components/LinkIntencao";
import type { CSSProperties } from "react";
import { Avatar } from "@/components/Avatar";
import { StatusPilula } from "@/components/StatusPilula";
import { Cabecalho } from "@/components/Cabecalho";
import { CartaoDestaque, destaquesSemDados, itensDestaque, TEXTO_SEM_DESTAQUES } from "@/components/Destaques";
import { estiloDoJogo, hrefRanking } from "@/components/PaginaRanking";
import { SeletorJogo } from "@/components/SeletorJogo";
import { Sparkline } from "@/components/Sparkline";
import { VariacaoPosicao } from "@/components/Variacao";
import { racaAvatar } from "@/lib/faccoes";
import { JOGOS, infoPeriodo } from "@/lib/jogos";
import { dataDaColeta, janelaDoPeriodo, maisEloDoPeriodo, rankingVisivel } from "@/lib/ranking";
import { diaMes } from "@/lib/formato";
import { janelaGeral } from "@/lib/janela";
import { ChipJogo } from "@/components/ChipJogo";
import { FaixaMudancas } from "@/components/FaixaMudancas";
import { mudancasGerais } from "@/lib/mudancas";
import { PainelHoje } from "@/components/PainelHoje";
import { metadadosDaPagina } from "@/lib/compartilhar";
import { temporadaNova } from "@/lib/temporada-nova";

export const metadata = metadadosDaPagina({ caminho: "/" });

export default function Inicio() {
  const semana = infoPeriodo("7d");
  const porJogo = JOGOS.map((jogo) => ({ jogo, linhas: rankingVisivel(jogo.id, "7d"), temporada: temporadaNova(jogo.id, "7d") }));
  const datas = JOGOS.map((j) => dataDaColeta(j.id)?.getTime() ?? 0).filter(Boolean);
  const coleta = datas.length ? new Date(Math.max(...datas)) : null;
  const semanaParcial = janelaGeral(JOGOS.map((j) => janelaDoPeriodo(j.id, "7d")));
  return (
    <>
      <Cabecalho
        titulo="Os melhores brasileiros do RTS"
        lead="Ranking dos jogadores brasileiros de Warcraft III, Age of Mythology, Age of Empires II, Age of Empires IV e StarCraft II, com quem subiu, quem caiu e cartões prontos para postar."
      >
        <SeletorJogo href={(id) => hrefRanking(id)} />
        {coleta ? <StatusPilula iso={coleta.toISOString()} /> : null}
      </Cabecalho>
      <FaixaMudancas mudancas={mudancasGerais()} comJogo />
      <main>
        <section className="band" aria-labelledby="top5">
          <div className="wrap">
            <h2 id="top5">Top 5 de cada jogo</h2>
            <p className="meta intro">Setas e mini gráficos mostram a semana{semanaParcial ? ` (histórico desde ${diaMes(new Date(semanaParcial.desde))}; a semana vai se completando)` : ""}.</p>
            <div className="grade-jogos">
              {porJogo.map(({ jogo, linhas, temporada }, i) => (
                <article className="cartao-jogo entrada" key={jogo.id} style={{ ...estiloDoJogo(jogo), "--i": i } as CSSProperties}>
                  <div>
                    <ChipJogo jogo={jogo} />
                    <h3>{jogo.nome}</h3>
                  </div>
                  {linhas.length === 0 ? <p className="meta">Sem dados ainda: a primeira coleta deste jogo não deu certo.</p> : null}
                  {temporada ? (
                    <p className="aviso-temporada">
                      <span className="selo-temporada">Temporada nova</span>
                      Variações da semana recomeçam com a temporada.
                    </p>
                  ) : null}
                  <ol className={semVar(linhas) ? "sem-var" : undefined}>
                    {linhas.slice(0, 5).map((l) => (
                      <li key={l.id} className={l.posicao === 1 ? "linha-lider" : undefined}>
                        <b>{l.posicao}</b>
                        <Avatar nome={l.nick} fotoUrl={l.fotoUrl} tamanho={28} posicao={l.posicao} raca={racaAvatar(jogo.id, l)} />
                        <span className="cj-nick">
                          <Link href={`/jogador/${l.slug}#${jogo.id}`}>{l.nick}</Link>
                        </span>
                        <Sparkline pontos={l.serie} largura={48} altura={18} rotulo={jogo.rating} />
                        <span className="cj-elo num">{l.elo}</span>
                        {semVar(linhas) ? null : temporada && l.novo ? (
                          <span className="var same" aria-label="temporada nova, sem variação">
                            –
                          </span>
                        ) : (
                          <VariacaoPosicao linha={l} />
                        )}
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
        <PainelHoje />
        <section className="band cards" aria-labelledby="pauta">
          <div className="wrap">
            <h2 id="pauta">Destaques da semana por jogo</h2>
            <p className="meta intro">Prontos para virar post.</p>
            {porJogo.map(({ jogo, linhas, temporada }) => {
              const itens = itensDestaque(linhas, semana.naJanela, maisEloDoPeriodo(jogo.id, "7d"));
              const cheios = itens.filter((item) => item.linha);
              return (
              <div key={jogo.id} className="pauta-jogo" style={estiloDoJogo(jogo)}>
                <h3>
                  <ChipJogo jogo={jogo} /> {jogo.nome}
                </h3>
                {destaquesSemDados(linhas) || cheios.length === 0 ? (
                  <p className="pauta-vazia">{TEXTO_SEM_DESTAQUES}</p>
                ) : (
                  <div className={cheios.length < itens.length ? "pauta pauta-parcial" : "pauta"}>
                    {cheios.map((item, i) => (
                      <CartaoDestaque key={item.tipo} item={item} indice={i} />
                    ))}
                    {/* Cartões sem dado saem; uma linha explica o que falta. */}
                    {cheios.length < itens.length ? (
                      <p className="pauta-vazia pauta-falta">
                        {temporada ? (
                          <>
                            <span className="selo-temporada">Temporada nova</span>
                            Subidas, quedas e {jogo.rating} da semana voltam quando houver uma semana de coletas na temporada.
                          </>
                        ) : (
                          <>{itens.filter((item) => !item.linha).map((item) => item.vazio).join(" · ")}.</>
                        )}
                      </p>
                    ) : null}
                  </div>
                )}
              </div>
              );
            })}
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

/** Sem histórico da semana para o top 5 do jogo, a coluna de variação só teria traços. */
function semVar(linhas: { semHistorico?: boolean }[]) {
  const top = linhas.slice(0, 5);
  return top.length > 0 && top.every((l) => l.semHistorico);
}
