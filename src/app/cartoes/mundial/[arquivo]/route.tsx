import { ImageResponse } from "next/og";
import { FORMATOS } from "@/lib/cartoes-config";
import { elementoMundial, prepararCamadasMundial } from "@/lib/cartao-mundial";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";

// Cartão "Brasil no mundial" (brasileiros no top 10, 100, 500 e 1000 mundial de cada jogo): stories, feed e horizontal 16:9.
export const dynamic = "force-static";

export function generateStaticParams() {
  return FORMATOS.map((f) => ({ arquivo: `${f.id}.png` }));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/mundial/[arquivo]">) {
  const { arquivo } = await params;
  const dim = FORMATOS.find((f) => `${f.id}.png` === arquivo);
  if (!dim) return new Response("Cartão não encontrado", { status: 404 });
  await prepararCamadasMundial();
  return new ImageResponse(elementoMundial(dim.id), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
