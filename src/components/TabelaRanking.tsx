import Link from "next/link";
import type { Jogo, LinhaRanking } from "@/lib/tipos";
import { VariacaoElo, VariacaoPosicao } from "./Variacao";

export function TabelaRanking({ jogo, linhas }: { jogo: Jogo; linhas: LinhaRanking[] }) {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">#</th>
          <th scope="col">Var.</th>
          <th scope="col">Jogador</th>
          <th scope="col" className="hide-s">
            {jogo.rotuloFaccao}
          </th>
          <th scope="col" className="num">
            ELO
          </th>
          <th scope="col" className="num">
            Var. ELO
          </th>
          <th scope="col" className="num hide-s">
            Mundial
          </th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((l) => (
          <tr key={l.conta.id}>
            <td className="pos">{l.atual.posicaoBR}</td>
            <td>
              <VariacaoPosicao linha={l} />
            </td>
            <td className="nick">
              <Link href={`/jogador/${l.jogador.slug}#${jogo.id}`}>{l.conta.nickNoJogo}</Link>
              {l.jogador.verificado ? (
                <span className="selo" title="Nacionalidade verificada" aria-label="verificado">
                  ✔
                </span>
              ) : null}
            </td>
            <td className="civ hide-s">{l.conta.faccaoPrincipal}</td>
            <td className="num elo">{l.atual.elo}</td>
            <td className="num">{l.novo ? <span className="same">–</span> : <VariacaoElo valor={l.variacaoElo} />}</td>
            <td className="num hide-s civ">#{l.atual.posicaoMundial}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
