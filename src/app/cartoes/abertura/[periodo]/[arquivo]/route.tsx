import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS_ABERTURA } from "@/lib/cartoes-config";
import { elementoAbertura } from "@/lib/capa-abertura";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, PERIODOS, ehPeriodo } from "@/lib/jogos";

// Capa de abertura do ranking do dia, da semana e do mês (o #1 de cada jogo): uma em feed 4:5 e uma em stories 9:16 por período.
export const dynamic = "force-static";

export function generateStaticParams() {
  return PERIODOS.flatMap((p) => FORMATOS_ABERTURA.map((f) => ({ periodo: p.id, arquivo: `${f.id}.png` })));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/abertura/[periodo]/[arquivo]">) {
  if (await cartoesAdiados("abertura", params)) return cartaoAdiado();
  const { periodo, arquivo } = await params;
  const dim = FORMATOS_ABERTURA.find((f) => `${f.id}.png` === arquivo);
  if (!dim || !ehPeriodo(periodo)) return new Response("Capa não encontrada", { status: 404 });
  await Promise.all(JOGOS.map((j) => prepararFotos(j.id)));
  return respostaCartao(elementoAbertura(dim.id, periodo), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
