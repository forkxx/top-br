import type { Metadata } from "next";
import { Cabecalho } from "@/components/Cabecalho";
import { HORAS_ENTRE_COLETAS, LISTA } from "@/lib/dados";
import type { JogoId } from "@/lib/tipos";
import { JOGOS } from "@/lib/jogos";
import { FORMULARIO_JOGADOR_URL, URL_PEDIDO_JOGADOR } from "@/lib/marca";

export const metadata: Metadata = { title: "Sobre" };

const COLETA: Record<JogoId, string> = {
  aoe4: "Contas com país BR no ranqueado solo (até as 200 primeiras) e civilização mais jogada das 100 primeiras",
  aoe2: "Brasileiros entre os 5.000 primeiros do mundo no 1v1 Random Map, com a foto da Steam e a civilização mais usada nas partidas 1v1 recentes",
  wc3: "Brasileiros em todas as ligas do ladder 1v1, gateways Europa e América, com a raça de maior MMR e o retrato escolhido no W3Champions",
  aom: "Brasileiros entre os 3.000 primeiros do mundo na Supremacia 1v1, com a foto da Steam e o deus mais usado nas partidas 1v1 recentes",
  sc2: "Ladder da CBSC2 (Circuito Brasileiro de StarCraft II): jogadores da comunidade brasileira que se inscreveram no ranking pela Battle.net, com o maior MMR de cada um entre suas contas e raças. A fonte não informa vitórias, derrotas, posição mundial nem foto",
};

export default function Page() {
  return (
    <>
      <Cabecalho
        titulo="Sobre o Top BR"
        lead="Um lugar para acompanhar a evolução dos jogadores brasileiros de RTS e gerar conteúdo pronto para as redes."
      />
      <main className="band">
        <div className="wrap prosa">
          <h2>De onde vêm os dados</h2>
          <p>
            Um robô no GitHub Actions consulta o ranking 1v1 de cada jogo a cada {HORAS_ENTRE_COLETAS} horas e guarda o
            resultado no repositório do site. O site lê essas coletas e calcula a posição no Brasil e as variações. Só são
            usados dados públicos dos ladders (nick, rating, posição, vitórias e derrotas, país e foto do perfil).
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
              <b>Variação de rating</b> = rating atual − rating anterior. O rating é o MMR no Warcraft III e no
              StarCraft II (como nas fontes, W3Champions e CBSC2) e o ELO no Age of Mythology, Age of Empires II e Age
              of Empires IV.
            </li>
            <li>
              <b>NOVO</b> aparece para quem não estava no ranking no início do período.
            </li>
            <li>
              Enquanto não houver uma coleta perto do início do período (nos primeiros dias de cada jogo, ou logo depois
              de uma virada de temporada), a variação aparece como <b>–</b>, sem dados ainda.
            </li>
          </ul>

          <h2>Fontes</h2>
          <p>Nenhuma fonte é oficial da Microsoft ou da Blizzard: são projetos da comunidade ou a API usada pelos jogos, e podem mudar sem aviso.</p>
          <table>
            <thead>
              <tr>
                <th scope="col">Jogo</th>
                <th scope="col">Fonte</th>
                <th scope="col">O que é coletado</th>
              </tr>
            </thead>
            <tbody>
              {JOGOS.map((j) => (
                <tr key={j.id}>
                  <td>
                    {j.nome} ({j.modo})
                  </td>
                  <td>{j.fonte}</td>
                  <td>{COLETA[j.id]}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2>Quem é brasileiro?</h2>
          <p>
            {LISTA.regra === "pais"
              ? "Entra no ranking toda conta com o Brasil como país no perfil da fonte, mais as contas da lista curada do Top BR. "
              : "Entram no ranking só as contas da lista curada do Top BR. "}
            A bandeira sozinha às vezes falha (perfis sem país, estrangeiros com bandeira BR, contas alternativas), por isso a
            lista curada pode incluir, excluir e juntar contas. Quem está nela ganha o selo ✔.
          </p>
          <p>
            No StarCraft II a Battle.net não informa o país, então o ranking vem da ladder da CBSC2, onde só entra quem se
            inscreveu na comunidade brasileira.
          </p>

          <h2 id="pedidos">Inclusão, correção e remoção</h2>
          <p>
            Qualquer jogador pode pedir para entrar na lista curada, corrigir dados (nick, país, conta errada), juntar
            contas ou sair do ranking. O site usa só dados públicos dos ladders, e a remoção é atendida sempre que
            pedida (LGPD).
          </p>
          <p className="acoes-pedido">
            {FORMULARIO_JOGADOR_URL && (
              <a className="btn forte" href={FORMULARIO_JOGADOR_URL} target="_blank" rel="noopener noreferrer">
                Fazer um pedido
              </a>
            )}
            <a
              className={FORMULARIO_JOGADOR_URL ? "btn link-externo" : "btn forte"}
              href={URL_PEDIDO_JOGADOR}
              target="_blank"
              rel="noopener noreferrer"
            >
              {FORMULARIO_JOGADOR_URL ? "Pedir pelo GitHub" : "Fazer um pedido (conta no GitHub)"}
            </a>
          </p>
          <p>
            {FORMULARIO_JOGADOR_URL
              ? "O formulário não pede conta e só a equipe do Top BR vê as respostas. O pedido pelo GitHub fica público."
              : "O pedido abre um formulário no GitHub, que pede uma conta gratuita e fica público: não coloque dados pessoais nele."}
          </p>
        </div>
      </main>
    </>
  );
}
