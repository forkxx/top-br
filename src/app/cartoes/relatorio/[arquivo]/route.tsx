import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS } from "@/lib/cartoes-config";
import { elementoRelatorio } from "@/lib/cartao-relatorio";
import { prepararCamadasGerais } from "@/lib/cartoes-variacao";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS } from "@/lib/jogos";

// Cartão geral "Relatório do dia" (o mais importante das últimas 24 h de todos os jogos, com os dados do painel Hoje): stories, feed e horizontal 16:9.
export const dynamic = "force-static";

export function generateStaticParams() {
  return FORMATOS.map((f) => ({ arquivo: `${f.id}.png` }));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/relatorio/[arquivo]">) {
  if (cartoesAdiados()) return cartaoAdiado();
  const { arquivo } = await params;
  const dim = FORMATOS.find((f) => `${f.id}.png` === arquivo);
  if (!dim) return new Response("Cartão não encontrado", { status: 404 });
  await Promise.all([prepararCamadasGerais(), ...JOGOS.map((j) => prepararFotos(j.id))]);
  return respostaCartao(elementoRelatorio(dim.id), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
