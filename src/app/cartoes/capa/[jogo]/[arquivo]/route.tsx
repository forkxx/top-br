import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS_CAPA, elementoCapa } from "@/lib/cartoes";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, ehJogoId } from "@/lib/jogos";

// Capa do ranking da semana: uma por jogo em cada formato (feed 4:5, stories 9:16 e horizontal 16:9), gerada no build.
export const dynamic = "force-static";

export function generateStaticParams() {
  return JOGOS.flatMap((j) => FORMATOS_CAPA.map((f) => ({ jogo: j.id, arquivo: `${f.id}.png` })));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/capa/[jogo]/[arquivo]">) {
  if (await cartoesAdiados("capa", params)) return cartaoAdiado();
  const { jogo, arquivo } = await params;
  const dim = FORMATOS_CAPA.find((f) => `${f.id}.png` === arquivo);
  if (!ehJogoId(jogo) || !dim) return new Response("Capa não encontrada", { status: 404 });
  await prepararFotos(jogo);
  return respostaCartao(elementoCapa({ jogoId: jogo, formato: dim.id }), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
