import { ImageResponse } from "next/og";
import { prepararCamadas, elementoCartaoJogador, jogadoresComCartao } from "@/lib/cartoes";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, PERIODOS, ehJogoId, ehPeriodo } from "@/lib/jogos";

// Destaque do jogador no stories (1080×1920), um PNG por jogador, jogo e período, gerado no build.
export const dynamic = "force-static";

export function generateStaticParams() {
  return JOGOS.flatMap((j) =>
    PERIODOS.flatMap((p) => jogadoresComCartao(j.id).map((x) => ({ jogo: j.id, periodo: p.id, arquivo: `${x.slug}.png` }))),
  );
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/jogador/[jogo]/[periodo]/stories/[arquivo]">) {
  const { jogo, periodo, arquivo } = await params;
  if (!ehJogoId(jogo) || !ehPeriodo(periodo) || !arquivo.endsWith(".png")) {
    return new Response("Cartão não encontrado", { status: 404 });
  }
  await Promise.all([prepararFotos(jogo), prepararCamadas(jogo)]);
  const elemento = elementoCartaoJogador({ jogoId: jogo, periodo, slug: arquivo.replace(/\.png$/, ""), formato: "stories" });
  if (!elemento) return new Response("Cartão não encontrado", { status: 404 });
  return new ImageResponse(elemento, { width: 1080, height: 1920, fonts: FONTES_CARTAO });
}
