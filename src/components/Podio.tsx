import Link from "next/link";
import type { Jogo, LinhaVisivel } from "@/lib/tipos";
import { Avatar } from "./Avatar";
import { Contador } from "./Contador";
import { SeloFaccao } from "./SeloFaccao";
import { VariacaoElo, VariacaoPosicao } from "./Variacao";

/** Pódio do top 3: o 1º no centro e maior, o 2º à esquerda e o 3º à direita. */
export function Podio({ jogo, linhas }: { jogo: Jogo; linhas: LinhaVisivel[] }) {
  const ordem = [linhas[1], linhas[0], linhas[2]].filter(Boolean);
  return (
    <ul className="podio" aria-label="Top 3">
      {ordem.map((l) => (
        <li className={`degrau degrau-${l.posicao}`} key={l.id} data-id={l.id}>
          <Avatar nome={l.nick} fotoUrl={l.fotoUrl} uf={l.uf} tamanho={l.posicao === 1 ? 76 : 60} />
          <Link className="podio-nick" href={`/jogador/${l.slug}#${jogo.id}`}>
            {l.nick}
          </Link>
          {l.faccao ? <SeloFaccao jogoId={jogo.id} nome={l.faccao} cor={l.corFaccao} rotulo={jogo.rotuloFaccao} /> : null}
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
