import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { IMAGEM_COMPARTILHAR } from "@/lib/compartilhar";
import { elementoImagemJogador, linhaDaImagemLink, slugsComImagemLink } from "@/lib/imagem-jogador";

// Prévia do link do perfil (1200 × 630), uma por jogador do top 100 de algum jogo: /cartoes/link/<slug>.png.
export const dynamic = "force-static";

export function generateStaticParams() {
  return slugsComImagemLink().map((slug) => ({ arquivo: `${slug}.png` }));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/link/[arquivo]">) {
  if (await cartoesAdiados("link", params)) return cartaoAdiado();
  const { arquivo } = await params;
  const achado = linhaDaImagemLink(arquivo.replace(/\.png$/, ""));
  if (!achado) return new Response("Imagem não encontrada", { status: 404 });
  await prepararFotos(achado.jogo.id);
  return respostaCartao(elementoImagemJogador(achado.jogo, achado.linha), { width: IMAGEM_COMPARTILHAR.largura, height: IMAGEM_COMPARTILHAR.altura, fonts: FONTES_CARTAO });
}
