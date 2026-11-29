import { ImageResponse } from "next/og";
import { ARQUIVO_DESLIGADO, prepararCamadas, elementoCartaoJogador, imagemDesligada, jogadoresComCartao, ouDesligado } from "@/lib/cartoes";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, PERIODOS, ehJogoId, ehPeriodo } from "@/lib/jogos";

// Destaque do jogador no feed (1080×1080), um PNG por jogador, jogo e período, gerado no build.
// O do stories fica na pasta vizinha stories/[arquivo].
export const dynamic = "force-static";

export function generateStaticParams() {
  return ouDesligado(
    JOGOS.flatMap((j) =>
      PERIODOS.flatMap((p) => jogadoresComCartao(j.id).map((x) => ({ jogo: j.id, periodo: p.id, arquivo: `${x.slug}.png` }))),
    ),
    { jogo: "wc3", periodo: "7d", arquivo: ARQUIVO_DESLIGADO },
  );
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/jogador/[jogo]/[periodo]/[arquivo]">) {
  const { jogo, periodo, arquivo } = await params;
  if (arquivo === ARQUIVO_DESLIGADO) return imagemDesligada();
  if (!ehJogoId(jogo) || !ehPeriodo(periodo) || !arquivo.endsWith(".png")) {
    return new Response("Cartão não encontrado", { status: 404 });
  }
  await Promise.all([prepararFotos(jogo), prepararCamadas(jogo)]);
  const elemento = elementoCartaoJogador({ jogoId: jogo, periodo, slug: arquivo.replace(/\.png$/, "") });
  if (!elemento) return new Response("Cartão não encontrado", { status: 404 });
  return new ImageResponse(elemento, { width: 1080, height: 1080, fonts: FONTES_CARTAO });
}
