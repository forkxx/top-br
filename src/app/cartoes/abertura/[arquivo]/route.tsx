import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS_ABERTURA } from "@/lib/cartoes-config";
import { elementoAbertura } from "@/lib/capa-abertura";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS } from "@/lib/jogos";

// Capa de abertura do ranking da semana (o #1 de cada jogo): uma em feed 4:5 e uma em stories 9:16.
export const dynamic = "force-static";

export function generateStaticParams() {
  return FORMATOS_ABERTURA.map((f) => ({ arquivo: `${f.id}.png` }));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/abertura/[arquivo]">) {
  if (cartoesAdiados()) return cartaoAdiado();
  const { arquivo } = await params;
  const dim = FORMATOS_ABERTURA.find((f) => `${f.id}.png` === arquivo);
  if (!dim) return new Response("Capa não encontrada", { status: 404 });
  await Promise.all(JOGOS.map((j) => prepararFotos(j.id)));
  return respostaCartao(elementoAbertura(dim.id), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
