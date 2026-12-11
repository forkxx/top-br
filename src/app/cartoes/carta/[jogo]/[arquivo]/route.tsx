import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { ARQUIVO_DESLIGADO, CARTA, elementoCarta, imagemDesligada, jogadoresComCartao, ouDesligado } from "@/lib/cartoes";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, ehJogoId } from "@/lib/jogos";

// Carta colecionável (PNG 1080×1350) de jogador. Desde 30/11/2026 a carta é gerada no navegador,
// pelo Estúdio (/cartoes/?modelo=carta&jogador=<slug>), com o mesmo desenho: no build ela custava
// 7 PNGs por jogador ligado (em 29/11 o build com todos ligados levou 52,5 min).
// Para voltar a gerar no build, troque PNG_DE_JOGADOR_NO_BUILD para true.
export const dynamic = "force-static";

const PNG_DE_JOGADOR_NO_BUILD = false;

export function generateStaticParams() {
  return ouDesligado(
    PNG_DE_JOGADOR_NO_BUILD ? JOGOS.flatMap((j) => jogadoresComCartao(j.id).map((x) => ({ jogo: j.id, arquivo: `${x.slug}.png` }))) : [],
    { jogo: "wc3", arquivo: ARQUIVO_DESLIGADO },
  );
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/carta/[jogo]/[arquivo]">) {
  if (await cartoesAdiados("carta", params)) return cartaoAdiado();
  const { jogo, arquivo } = await params;
  if (arquivo === ARQUIVO_DESLIGADO) return imagemDesligada();
  if (!ehJogoId(jogo) || !arquivo.endsWith(".png")) return new Response("Carta não encontrada", { status: 404 });
  await prepararFotos(jogo);
  const elemento = elementoCarta({ jogoId: jogo, slug: arquivo.replace(/\.png$/, "") });
  if (!elemento) return new Response("Carta não encontrada", { status: 404 });
  return respostaCartao(elemento, { width: CARTA.largura, height: CARTA.altura, fonts: FONTES_CARTAO });
}
