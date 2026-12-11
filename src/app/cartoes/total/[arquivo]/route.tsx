import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS } from "@/lib/cartoes-config";
import { elementoTotal, prepararCamadasTotal } from "@/lib/cartao-total";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";

// Cartão "Brasileiros nas rankeds" (total de contas BR no ranking de cada jogo e a soma): stories, feed e horizontal 16:9.
export const dynamic = "force-static";

export function generateStaticParams() {
  return FORMATOS.map((f) => ({ arquivo: `${f.id}.png` }));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/total/[arquivo]">) {
  if (await cartoesAdiados("total", params)) return cartaoAdiado();
  const { arquivo } = await params;
  const dim = FORMATOS.find((f) => `${f.id}.png` === arquivo);
  if (!dim) return new Response("Cartão não encontrado", { status: 404 });
  await prepararCamadasTotal();
  return respostaCartao(elementoTotal(dim.id), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
