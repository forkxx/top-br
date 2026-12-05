import type { Metadata } from "next";
import { metadadosDaPagina } from "@/lib/compartilhar";
import { Cabecalho } from "@/components/Cabecalho";
import { JOGADORES, LISTA } from "@/lib/dados";
import { buscarJogo, JOGOS } from "@/lib/jogos";
import { TAMANHO_AMPLIADO, contasDoJogador, rankingDoJogo } from "@/lib/ranking";
import { ListaJogadores } from "@/components/ListaJogadores";
import { contarBrasileiros } from "@/components/Rodape";

export const metadata: Metadata = metadadosDaPagina({
  titulo: "Jogadores",
  descricao: "Todos os jogadores brasileiros acompanhados pelo Top BR, com os jogos de RTS em que aparecem no ranking.",
  caminho: "/jogadores/",
});

export default function Page() {
  const jogadores = JOGADORES.map((j) => ({ jogador: j, contas: contasDoJogador(j.id) }))
    .filter((x) => x.contas.length > 0)
    .sort((a, b) => a.jogador.nick.localeCompare(b.jogador.nick, "pt-BR"));
  const fmt = new Intl.NumberFormat("pt-BR");
  // Posição e rating de cada conta no ranking do site (top 200 de cada jogo, como a tabela expandida).
  const noTop = new Map(JOGOS.flatMap((g) => rankingDoJogo(g.id, "7d", TAMANHO_AMPLIADO).map((l) => [l.conta.id, { pos: l.atual.posicaoBR, elo: l.atual.elo }] as const)));
  const noRanking = contarBrasileiros().jogadores;
  return (
    <>
      <Cabecalho
        titulo="Jogadores brasileiros"
        lead="Todos os jogadores acompanhados pelo Top BR, com os jogos em que aparecem no ranking."
      />
      <main className="band">
        <div className="wrap">
          <p className="meta" style={{ fontSize: 15, margin: 0 }}>
            <b className="destaque-numero">{fmt.format(jogadores.length)} jogadores</b> acompanhados
            {noRanking > 0 && noRanking !== jogadores.length ? `, dos quais ${fmt.format(noRanking)} aparecem na coleta mais recente` : ""}.{" "}
            {LISTA.regra === "pais"
              ? "Entram as contas com país BR no perfil da fonte, mais as da lista curada do Top BR. No StarCraft II, os inscritos na ladder da CBSC2."
              : "Entram só as contas da lista curada do Top BR."}
          </p>
          <ListaJogadores
            jogadores={jogadores.map(({ jogador, contas }) => ({
              id: jogador.id,
              slug: jogador.slug,
              nick: jogador.nick,
              fotoUrl: jogador.fotoUrl,
              uf: jogador.uf,
              jogos: contas.map((c) => ({ id: c.jogoId, sigla: buscarJogo(c.jogoId)!.sigla, pos: noTop.get(c.id)?.pos ?? null, elo: noTop.get(c.id)?.elo ?? null })),
            }))}
            jogos={JOGOS.filter((g) => jogadores.some((x) => x.contas.some((c) => c.jogoId === g.id))).map((g) => ({ id: g.id, sigla: g.sigla }))}
          />
        </div>
      </main>
    </>
  );
}
