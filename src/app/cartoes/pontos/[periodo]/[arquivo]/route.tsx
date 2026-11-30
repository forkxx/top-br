import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS } from "@/lib/cartoes-config";
import { elementoPontos } from "@/lib/cartao-pontos";
import { prepararCamadasGerais } from "@/lib/cartoes-variacao";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, PERIODOS, ehPeriodo } from "@/lib/jogos";

// Cartão geral "Ganhos e perdas" (10 maiores ganhos e 10 maiores perdas de pontos de ELO/MMR, todos os jogos juntos): stories, feed e horizontal 16:9.
export const dynamic = "force-static";

export function generateStaticParams() {
  return PERIODOS.flatMap((p) => FORMATOS.map((f) => ({ periodo: p.id, arquivo: `${f.id}.png` })));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/pontos/[periodo]/[arquivo]">) {
  if (cartoesAdiados()) return cartaoAdiado();
  const { periodo, arquivo } = await params;
  const dim = FORMATOS.find((f) => `${f.id}.png` === arquivo);
  if (!dim || !ehPeriodo(periodo)) return new Response("Cartão não encontrado", { status: 404 });
  await Promise.all([prepararCamadasGerais(), ...JOGOS.map((j) => prepararFotos(j.id))]);
  return respostaCartao(elementoPontos({ periodo, formato: dim.id }), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
