import { ImageResponse } from "next/og";
import { ARQUIVO_DESLIGADO, CARTA, elementoCarta, imagemDesligada, jogadoresComCartao, ouDesligado } from "@/lib/cartoes";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, ehJogoId } from "@/lib/jogos";

// Uma carta colecionável (PNG 1080×1350) por jogador do top de cada jogo, gerada no build.
export const dynamic = "force-static";

export function generateStaticParams() {
  return ouDesligado(
    JOGOS.flatMap((j) => jogadoresComCartao(j.id).map((x) => ({ jogo: j.id, arquivo: `${x.slug}.png` }))),
    { jogo: "wc3", arquivo: ARQUIVO_DESLIGADO },
  );
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/carta/[jogo]/[arquivo]">) {
  const { jogo, arquivo } = await params;
  if (arquivo === ARQUIVO_DESLIGADO) return imagemDesligada();
  if (!ehJogoId(jogo) || !arquivo.endsWith(".png")) return new Response("Carta não encontrada", { status: 404 });
  await prepararFotos(jogo);
  const elemento = elementoCarta({ jogoId: jogo, slug: arquivo.replace(/\.png$/, "") });
  if (!elemento) return new Response("Carta não encontrada", { status: 404 });
  return new ImageResponse(elemento, { width: CARTA.largura, height: CARTA.altura, fonts: FONTES_CARTAO });
}
