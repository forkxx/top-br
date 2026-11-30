import Link from "@/components/LinkIntencao";
import type { CSSProperties } from "react";
import type { Jogo, LinhaVisivel } from "@/lib/tipos";
import { racaAvatar } from "@/lib/faccoes";
import { Avatar } from "./Avatar";
import { Contador } from "./Contador";
import { IconeRaca } from "./SeloFaccao";
import { VariacaoElo, VariacaoPosicao } from "./Variacao";

/** Pódio do top 3: o 1º no centro e maior, o 2º à esquerda e o 3º à direita. */
export function Podio({ jogo, linhas, cascata = true }: { jogo: Jogo; linhas: LinhaVisivel[]; cascata?: boolean }) {
  const ordem = [linhas[1], linhas[0], linhas[2]].filter(Boolean);
  return (
    <ul className="podio" aria-label="Top 3">
      {ordem.map((l) => (
        <li
          className={`degrau degrau-${l.posicao}${cascata ? " entrada" : ""}`}
          key={l.id}
          data-id={l.id}
          // Na cascata o 1º aparece primeiro, depois o 2º e o 3º.
          style={cascata ? ({ "--i": l.posicao - 1 } as CSSProperties) : undefined}
        >
          <Avatar nome={l.nick} fotoUrl={l.fotoUrl} uf={l.uf} tamanho={l.posicao === 1 ? 76 : 60} posicao={l.posicao} raca={racaAvatar(jogo.id, l)} />
          <span className="podio-nome">
            {l.faccao && !racaAvatar(jogo.id, l) ? <IconeRaca jogoId={jogo.id} nome={l.faccao} cor={l.corFaccao} rotulo={jogo.rotuloFaccao} /> : null}
            <Link className="podio-nick" href={`/jogador/${l.slug}#${jogo.id}`}>
              {l.nick}
            </Link>
          </span>
          <Contador className="podio-elo num" valor={l.elo} />
          <div className="podio-var">
            <VariacaoPosicao linha={l} />
            {l.novo || l.semHistorico ? null : <VariacaoElo valor={l.variacaoElo} />}
          </div>
          <div className="podio-base" aria-hidden="true">
            <span>{l.posicao}</span>
          </div>
          <span className="sr-only">{`${l.posicao}º lugar`}</span>
        </li>
      ))}
    </ul>
  );
}
