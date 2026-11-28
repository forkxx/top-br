import type { Metadata } from "next";
import { Cabecalho } from "@/components/Cabecalho";
import { HORAS_ENTRE_COLETAS } from "@/lib/dados-ficticios";
import { JOGOS } from "@/lib/jogos";

export const metadata: Metadata = { title: "Sobre" };

export default function Page() {
  return (
    <>
      <Cabecalho
        titulo="Sobre o Top BR"
        lead="Um lugar para acompanhar a evolução dos jogadores brasileiros de RTS e gerar conteúdo pronto para as redes."
      />
      <main className="band">
        <div className="wrap prosa">
          <h2>Dados de exemplo</h2>
          <p>
            Esta versão do site usa apenas dados fictícios. Nenhum nick, ELO, posição ou partida corresponde a um
            jogador real. Os nicks foram inventados a partir da fauna, da flora e do folclore brasileiros justamente
            para não confundir com ninguém.
          </p>

          <h2>Como o ranking funciona</h2>
          <p>
            A cada {HORAS_ENTRE_COLETAS} horas o site guarda uma foto (snapshot) do ranking de cada jogo. As variações
            comparam a foto mais recente com a foto mais próxima do início do período escolhido (24 horas, 7 dias ou 30
            dias):
          </p>
          <ul>
            <li>
              <b>Variação de posição</b> = posição anterior − posição atual. Positivo significa que o jogador subiu.
            </li>
            <li>
              <b>Variação de ELO</b> = ELO atual − ELO anterior.
            </li>
            <li>
              <b>NOVO</b> aparece para quem não estava no ranking no início do período.
            </li>
          </ul>

          <h2>Fontes previstas</h2>
          <p>Nenhuma fonte foi ligada ainda. Antes de usar dados reais, cada uma será verificada (endpoints, limites, termos e se o país do jogador vem no dado).</p>
          <table>
            <thead>
              <tr>
                <th scope="col">Jogo</th>
                <th scope="col">Fonte prevista</th>
              </tr>
            </thead>
            <tbody>
              {JOGOS.map((j) => (
                <tr key={j.id}>
                  <td>
                    {j.nome} ({j.modo})
                  </td>
                  <td>{j.fonte}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2>Quem é brasileiro?</h2>
          <p>
            O país informado na fonte é o ponto de partida, mas a bandeira sozinha falha (VPN, perfis sem país,
            estrangeiros com bandeira BR). Por isso a lista passa por curadoria, e quem foi confirmado manualmente ganha
            o selo ✔ de nacionalidade verificada.
          </p>

          <h2 id="pedidos">Inclusão, correção e remoção</h2>
          <p>
            Em breve qualquer jogador poderá pedir para entrar na lista, corrigir dados ou sair do ranking. O site usa
            só dados públicos dos ladders, e a remoção será atendida sempre que pedida (LGPD).
          </p>
        </div>
      </main>
    </>
  );
}
