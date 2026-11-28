import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { FORMATOS, MODELOS, ehFormato, ehModelo, elementoCartao } from "@/lib/cartoes";
import { JOGOS, PERIODOS, ehJogoId, ehPeriodo } from "@/lib/jogos";

const pasta = join(process.cwd(), "assets/fonts");
const fontes = [
  { name: "Barlow", data: readFileSync(join(pasta, "barlow-condensed-latin-700-normal.woff")), weight: 700 as const },
  { name: "Inter", data: readFileSync(join(pasta, "inter-latin-500-normal.woff")), weight: 500 as const },
  { name: "Inter", data: readFileSync(join(pasta, "inter-latin-700-normal.woff")), weight: 700 as const },
].map((f) => ({ ...f, style: "normal" as const }));

// Necessário no export estático: cada cartão vira um arquivo PNG no build.
export const dynamic = "force-static";

export function generateStaticParams() {
  return JOGOS.flatMap((j) =>
    PERIODOS.flatMap((p) =>
      MODELOS.flatMap((m) => FORMATOS.map((f) => ({ jogo: j.id, periodo: p.id, modelo: m.id, arquivo: `${f.id}.png` }))),
    ),
  );
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/imagem/[jogo]/[periodo]/[modelo]/[arquivo]">) {
  const { jogo, periodo, modelo, arquivo } = await params;
  const formato = arquivo.replace(/\.png$/, "");
  if (!ehJogoId(jogo) || !ehPeriodo(periodo) || !ehModelo(modelo) || !arquivo.endsWith(".png") || !ehFormato(formato)) {
    return new Response("Cartão não encontrado", { status: 404 });
  }
  const dim = FORMATOS.find((f) => f.id === formato)!;
  return new ImageResponse(elementoCartao({ jogoId: jogo, periodo, modelo, formato }), {
    width: dim.largura,
    height: dim.altura,
    fonts: fontes,
  });
}
