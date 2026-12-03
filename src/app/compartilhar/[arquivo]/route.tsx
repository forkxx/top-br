import { respostaCartao } from "@/lib/png-cartao";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { IMAGEM_COMPARTILHAR, IMAGENS_COMPARTILHAR } from "@/lib/compartilhar";
import { elementoCompartilharJogo, elementoCompartilharSite } from "@/lib/imagem-compartilhar";
import { buscarJogo } from "@/lib/jogos";

// Imagens de prévia do link (Open Graph / Twitter), 1200 × 630: /compartilhar/site.png e uma por jogo.
// Ficam fora de /cartoes e são desenhadas mesmo no build rápido (CARTOES_ADIADOS), porque o HTML
// de todas as páginas aponta para elas.
export const dynamic = "force-static";

export function generateStaticParams() {
  return IMAGENS_COMPARTILHAR.map((id) => ({ arquivo: `${id}.png` }));
}

export async function GET(_req: Request, { params }: RouteContext<"/compartilhar/[arquivo]">) {
  const id = (await params).arquivo.replace(/\.png$/, "");
  const jogo = buscarJogo(id);
  if (id !== "site" && !jogo) return new Response("Imagem não encontrada", { status: 404 });
  const elemento = jogo ? elementoCompartilharJogo(jogo) : elementoCompartilharSite();
  return respostaCartao(elemento, { width: IMAGEM_COMPARTILHAR.largura, height: IMAGEM_COMPARTILHAR.altura, fonts: FONTES_CARTAO });
}
