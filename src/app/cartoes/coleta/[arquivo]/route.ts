import { JOGOS } from "@/lib/jogos";
import { coletasRecentes, dataDaColeta, movimentoDaColeta, type MovimentoColeta } from "@/lib/ranking";
import { ESTADO } from "@/lib/dados";

// Horário das coletas, para a pílula do estúdio comparar a última coleta com a dos cartões.
// - ultima.json: sai em toda publicação, inclusive na etapa rápida (as páginas com os dados novos).
// - cartoes.json: o mesmo conteúdo, mas a etapa rápida do workflow troca este arquivo pelo da
//   publicação anterior, junto com os PNGs antigos (ver .github/workflows/pages.yml). Assim ele
//   diz de que coleta são os PNGs que estão no ar, e o `geradoEm` serve de versão das imagens.
// - `estado`: último sucesso e duração da coleta de cada jogo (dados/estado.json), para a barra de
//   progresso do estúdio prever a próxima coleta e quanto ela demora.
// - `movimento`: o que mudou no ranking de cada jogo entre as duas últimas coletas (quantos jogaram,
//   subiram, caíram e entraram), para o status da coleta no estúdio.
// - `historico`: horários das coletas guardadas de cada jogo nas últimas 30 h (régua do dia).
export const dynamic = "force-static";

export function generateStaticParams() {
  return [{ arquivo: "ultima.json" }, { arquivo: "cartoes.json" }];
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/coleta/[arquivo]">) {
  const { arquivo } = await params;
  if (arquivo !== "ultima.json" && arquivo !== "cartoes.json") return new Response("Não encontrado", { status: 404 });
  const jogos: Record<string, string | null> = {};
  const estado: Record<string, { ultimoSucesso: string | null; duracaoS: number | null }> = {};
  const movimento: Record<string, MovimentoColeta | null> = {};
  const historico: Record<string, string[]> = {};
  for (const j of JOGOS) {
    jogos[j.id] = dataDaColeta(j.id)?.toISOString() ?? null;
    estado[j.id] = { ultimoSucesso: ESTADO[j.id]?.ultimoSucesso ?? null, duracaoS: ESTADO[j.id]?.duracaoS ?? null };
    movimento[j.id] = movimentoDaColeta(j.id);
    historico[j.id] = coletasRecentes(j.id);
  }
  return Response.json({ geradoEm: new Date().toISOString(), jogos, estado, movimento, historico });
}
