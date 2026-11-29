import { ImageResponse } from "next/og";
import { FORMATOS, MODELOS_RANKING, ehFormato, ehModeloRanking, prepararCamadas, elementoCartao } from "@/lib/cartoes";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, PERIODOS, ehJogoId, ehPeriodo } from "@/lib/jogos";

// Necessário no export estático: cada cartão vira um arquivo PNG no build.
export const dynamic = "force-static";

export function generateStaticParams() {
  return JOGOS.flatMap((j) =>
    PERIODOS.flatMap((p) =>
      MODELOS_RANKING.flatMap((m) => FORMATOS.map((f) => ({ jogo: j.id, periodo: p.id, modelo: m.id, arquivo: `${f.id}.png` }))),
    ),
  );
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/imagem/[jogo]/[periodo]/[modelo]/[arquivo]">) {
  const { jogo, periodo, modelo, arquivo } = await params;
  const formato = arquivo.replace(/\.png$/, "");
  if (!ehJogoId(jogo) || !ehPeriodo(periodo) || !ehModeloRanking(modelo) || !arquivo.endsWith(".png") || !ehFormato(formato)) {
    return new Response("Cartão não encontrado", { status: 404 });
  }
  await Promise.all([prepararFotos(jogo), prepararCamadas(jogo)]);
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const elemento = elementoCartao({ jogoId: jogo, periodo, modelo, formato });
  return new ImageResponse(elemento, {
    width: dim.largura,
    height: dim.altura,
    fonts: FONTES_CARTAO,
  });
}
