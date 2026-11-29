import { CARTOES_DE_JOGADOR } from "@/lib/dados";
import { JOGOS } from "@/lib/jogos";
import { rankingDoJogo } from "@/lib/ranking";

// Lista pública de quem pode pedir cartão de jogador (os mesmos jogadores do ranking de 7 dias do estúdio).
// O workflow da fila de pedidos (.github/workflows/pedido-cartao.yml) lê este arquivo para conferir o slug.
export const dynamic = "force-static";

export function GET() {
  const jogos: Record<string, { slug: string; nick: string; posicao: number; ligado: boolean }[]> = {};
  for (const j of JOGOS) {
    jogos[j.id] = rankingDoJogo(j.id, "7d").map((l) => ({
      slug: l.jogador.slug,
      nick: l.conta.nickNoJogo,
      posicao: l.atual.posicaoBR,
      ligado: CARTOES_DE_JOGADOR.has(`${j.id}|${l.jogador.slug}`),
    }));
  }
  return Response.json({ geradoEm: new Date().toISOString(), jogos });
}
