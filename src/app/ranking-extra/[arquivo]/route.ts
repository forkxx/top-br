import { JOGOS, buscarJogo } from "@/lib/jogos";
import { rankingExtraPorPeriodo } from "@/lib/ranking";

// Do 101º ao 200º brasileiro de cada jogo nos três períodos (/ranking-extra/<jogo>.json). A página do
// ranking abre só com o top 100 e baixa este arquivo quando alguém clica em "Mostrar mais" depois do #100.
export const dynamic = "force-static";

export function generateStaticParams() {
  return JOGOS.map((j) => ({ arquivo: `${j.id}.json` }));
}

export async function GET(_req: Request, { params }: RouteContext<"/ranking-extra/[arquivo]">) {
  const { arquivo } = await params;
  const jogo = buscarJogo(arquivo.replace(/\.json$/, ""));
  if (!jogo) return new Response("Jogo não encontrado", { status: 404 });
  return Response.json(rankingExtraPorPeriodo(jogo.id));
}
