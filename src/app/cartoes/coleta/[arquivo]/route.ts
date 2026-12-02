import { JOGOS } from "@/lib/jogos";
import { dataDaColeta } from "@/lib/ranking";

// Horário das coletas, para a pílula do estúdio comparar a última coleta com a dos cartões.
// - ultima.json: sai em toda publicação, inclusive na etapa rápida (as páginas com os dados novos).
// - cartoes.json: o mesmo conteúdo, mas a etapa rápida do workflow troca este arquivo pelo da
//   publicação anterior, junto com os PNGs antigos (ver .github/workflows/pages.yml). Assim ele
//   diz de que coleta são os PNGs que estão no ar, e o `geradoEm` serve de versão das imagens.
export const dynamic = "force-static";

export function generateStaticParams() {
  return [{ arquivo: "ultima.json" }, { arquivo: "cartoes.json" }];
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/coleta/[arquivo]">) {
  const { arquivo } = await params;
  if (arquivo !== "ultima.json" && arquivo !== "cartoes.json") return new Response("Não encontrado", { status: 404 });
  const jogos: Record<string, string | null> = {};
  for (const j of JOGOS) jogos[j.id] = dataDaColeta(j.id)?.toISOString() ?? null;
  return Response.json({ geradoEm: new Date().toISOString(), jogos });
}
