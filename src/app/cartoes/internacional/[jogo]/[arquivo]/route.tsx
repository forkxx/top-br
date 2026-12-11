import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS, prepararCamadas } from "@/lib/cartoes";
import { elementoInternacional, fotosInternacionais } from "@/lib/cartao-internacional";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotosAvulsas } from "@/lib/fotos-cartao";
import { JOGOS, ehJogoId } from "@/lib/jogos";

// Cartão "Top 15 internacional" (top 15 mundial de cada jogo, com o país): stories, feed e horizontal 16:9.
export const dynamic = "force-static";

export function generateStaticParams() {
  return JOGOS.flatMap((j) => FORMATOS.map((f) => ({ jogo: j.id, arquivo: `${f.id}.png` })));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/internacional/[jogo]/[arquivo]">) {
  if (await cartoesAdiados("internacional", params)) return cartaoAdiado();
  const { jogo, arquivo } = await params;
  const dim = FORMATOS.find((f) => `${f.id}.png` === arquivo);
  if (!dim || !ehJogoId(jogo)) return new Response("Cartão não encontrado", { status: 404 });
  await Promise.all([prepararFotosAvulsas(fotosInternacionais(jogo)), prepararCamadas(jogo)]);
  return respostaCartao(elementoInternacional({ jogoId: jogo, formato: dim.id }), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
