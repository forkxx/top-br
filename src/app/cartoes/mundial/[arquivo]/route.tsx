import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS } from "@/lib/cartoes-config";
import { elementoMundial, prepararCamadasMundial } from "@/lib/cartao-mundial";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS } from "@/lib/jogos";

// Cartão "Brasil no mundial" (brasileiros no top 10, 100 e 500 mundial de cada jogo, com nick, posição e ícone): stories, feed e horizontal 16:9.
export const dynamic = "force-static";

export function generateStaticParams() {
  return FORMATOS.map((f) => ({ arquivo: `${f.id}.png` }));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/mundial/[arquivo]">) {
  if (cartoesAdiados()) return cartaoAdiado();
  const { arquivo } = await params;
  const dim = FORMATOS.find((f) => `${f.id}.png` === arquivo);
  if (!dim) return new Response("Cartão não encontrado", { status: 404 });
  await Promise.all([prepararCamadasMundial(), ...JOGOS.map((j) => prepararFotos(j.id))]);
  return respostaCartao(elementoMundial(dim.id), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
