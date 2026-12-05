import { JOGADORES } from "@/lib/dados";
import { JOGOS, buscarJogo } from "@/lib/jogos";
import { TAMANHO_AMPLIADO, contasDoJogador, rankingDoJogo } from "@/lib/ranking";

// Índice leve dos jogadores (/busca.json): slug, nick e o melhor jogo com a posição no Brasil.
// Usado pela página não encontrada ("Você quis dizer…?" e busca); só é baixado quando alguém precisa.
export const dynamic = "force-static";

export async function GET() {
  const noTop = new Map(JOGOS.flatMap((g) => rankingDoJogo(g.id, "7d", TAMANHO_AMPLIADO).map((l) => [l.conta.id, l.atual.posicaoBR] as const)));
  const itens = JOGADORES.flatMap((j) => {
    const contas = contasDoJogador(j.id);
    if (!contas.length) return [];
    const melhor = contas
      .map((c) => ({ sigla: buscarJogo(c.jogoId)!.sigla, pos: noTop.get(c.id) ?? null }))
      .sort((a, b) => (a.pos ?? 1e9) - (b.pos ?? 1e9))[0];
    // [slug, nick, jogo, posição no Brasil ou 0]
    return [[j.slug, j.nick, melhor.sigla, melhor.pos ?? 0]];
  });
  return Response.json(itens);
}
