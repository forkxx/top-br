import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS, arquivoRelatorio } from "@/lib/cartoes-config";
import { elementoRelatorio } from "@/lib/cartao-relatorio";
import { prepararCamadasGerais } from "@/lib/cartoes-variacao";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, PERIODOS } from "@/lib/jogos";

// Cartão geral "Relatório do dia / da semana / do mês" (o mais importante do período em todos os jogos): stories, feed e horizontal 16:9.
// O de 24 h mantém o nome de sempre (stories.png); semana e mês ganham o período no nome (stories-7d.png, stories-30d.png).
export const dynamic = "force-static";

const ARQUIVOS = PERIODOS.flatMap((p) => FORMATOS.map((f) => ({ periodo: p.id, dim: f, arquivo: arquivoRelatorio(f.id, p.id) })));

export function generateStaticParams() {
  return ARQUIVOS.map((a) => ({ arquivo: a.arquivo }));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/relatorio/[arquivo]">) {
  if (await cartoesAdiados("relatorio", params)) return cartaoAdiado();
  const { arquivo } = await params;
  const alvo = ARQUIVOS.find((a) => a.arquivo === arquivo);
  if (!alvo) return new Response("Cartão não encontrado", { status: 404 });
  const { dim, periodo } = alvo;
  await Promise.all([prepararCamadasGerais(), ...JOGOS.map((j) => prepararFotos(j.id))]);
  return respostaCartao(elementoRelatorio(dim.id, periodo), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
