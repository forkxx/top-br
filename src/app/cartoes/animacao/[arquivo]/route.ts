import { todasAnimacoes } from "@/lib/animacao";
import { todasAnimacoesInternacionais } from "@/lib/animacao-internacional";
import { arquivoAnimacao } from "@/lib/arquivo-animacao";

// Dados de cada animação do estúdio, um JSON por animação, baixado só quando ela é aberta.
// Antes iam todas dentro do HTML do estúdio (e de novo no pacote RSC): 5,6 MB antes da primeira miniatura.
export const dynamic = "force-static";

let cache: Map<string, unknown> | null = null;
function porArquivo() {
  if (!cache) {
    cache = new Map();
    for (const [chave, dados] of Object.entries({ ...todasAnimacoes(), ...todasAnimacoesInternacionais() })) cache.set(arquivoAnimacao(chave), dados);
  }
  return cache;
}

export function generateStaticParams() {
  return [...porArquivo().keys()].map((arquivo) => ({ arquivo }));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/animacao/[arquivo]">) {
  const dados = porArquivo().get((await params).arquivo);
  if (!dados) return new Response("Animação não encontrada", { status: 404 });
  return Response.json(dados);
}
