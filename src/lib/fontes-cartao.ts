import { readFileSync } from "node:fs";
import { join } from "node:path";

// Fontes dos PNGs (o ImageResponse não lê as fontes do site).
const pasta = join(process.cwd(), "assets/fonts");

// "CJK" é a fonte de reserva (chinês, japonês, coreano e cirílico): os textos listam "Inter, CJK" ou
// "Barlow, CJK", e só as letras que a Inter e a Barlow não têm saem dela (assets/fonts/LEIA-ME-CJK.txt).
export const FONTES_CARTAO = [
  { name: "Barlow", data: readFileSync(join(pasta, "barlow-condensed-latin-700-normal.woff")), weight: 700 as const },
  { name: "Inter", data: readFileSync(join(pasta, "inter-latin-500-normal.woff")), weight: 500 as const },
  { name: "Inter", data: readFileSync(join(pasta, "inter-latin-700-normal.woff")), weight: 700 as const },
  { name: "CJK", data: readFileSync(join(pasta, "cjk-subconjunto.woff")), weight: 400 as const },
].map((f) => ({ ...f, style: "normal" as const }));

/** Letras que a fonte de reserva desenha (além do Latin-1 das fontes principais). */
export const COBERTURA_CJK = new Set(Array.from(readFileSync(join(pasta, "cjk-cobertura.txt"), "utf8")));
