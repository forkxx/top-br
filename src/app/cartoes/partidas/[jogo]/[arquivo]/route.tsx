import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS, prepararCamadas } from "@/lib/cartoes";
import { JOGOS_VITORIAS, elementoVitorias } from "@/lib/cartao-vitorias";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { ehJogoId } from "@/lib/jogos";

// Cartão "Quem mais joga" (top 10 do ranking BR do jogo em número de partidas): stories, feed e horizontal 16:9.
// Só nos jogos com vitórias e derrotas na fonte (o SC2 fica de fora).
export const dynamic = "force-static";

export function generateStaticParams() {
  return JOGOS_VITORIAS.flatMap((j) => FORMATOS.map((f) => ({ jogo: j, arquivo: `${f.id}.png` })));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/partidas/[jogo]/[arquivo]">) {
  if (await cartoesAdiados("partidas", params)) return cartaoAdiado();
  const { jogo, arquivo } = await params;
  const dim = FORMATOS.find((f) => `${f.id}.png` === arquivo);
  if (!dim || !ehJogoId(jogo) || !JOGOS_VITORIAS.includes(jogo)) return new Response("Cartão não encontrado", { status: 404 });
  await Promise.all([prepararFotos(jogo), prepararCamadas(jogo)]);
  return respostaCartao(elementoVitorias({ jogoId: jogo, formato: dim.id, tipo: "partidas" }), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
