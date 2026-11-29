import { readFileSync } from "node:fs";
import { join } from "node:path";

// Arquivos do gerador de cartões de jogador no navegador: as mesmas fontes dos PNGs do build e o
// motor que transforma o desenho (SVG) em PNG. Só são baixados quando alguém pede um cartão.
export const dynamic = "force-static";

const ARQUIVOS: Record<string, { caminho: string; tipo: string }> = {
  "barlow-700.woff": { caminho: "assets/fonts/barlow-condensed-latin-700-normal.woff", tipo: "font/woff" },
  "inter-500.woff": { caminho: "assets/fonts/inter-latin-500-normal.woff", tipo: "font/woff" },
  "inter-700.woff": { caminho: "assets/fonts/inter-latin-700-normal.woff", tipo: "font/woff" },
  "resvg.wasm": { caminho: "node_modules/@resvg/resvg-wasm/index_bg.wasm", tipo: "application/wasm" },
};

export function generateStaticParams() {
  return Object.keys(ARQUIVOS).map((arquivo) => ({ arquivo }));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/gerador/[arquivo]">) {
  const a = ARQUIVOS[(await params).arquivo];
  if (!a) return new Response("Arquivo não encontrado", { status: 404 });
  return new Response(readFileSync(join(process.cwd(), a.caminho)), { headers: { "Content-Type": a.tipo } });
}
