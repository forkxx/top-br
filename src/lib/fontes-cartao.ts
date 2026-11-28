import { readFileSync } from "node:fs";
import { join } from "node:path";

// Fontes dos PNGs (o ImageResponse não lê as fontes do site).
const pasta = join(process.cwd(), "assets/fonts");

export const FONTES_CARTAO = [
  { name: "Barlow", data: readFileSync(join(pasta, "barlow-condensed-latin-700-normal.woff")), weight: 700 as const },
  { name: "Inter", data: readFileSync(join(pasta, "inter-latin-500-normal.woff")), weight: 500 as const },
  { name: "Inter", data: readFileSync(join(pasta, "inter-latin-700-normal.woff")), weight: 700 as const },
].map((f) => ({ ...f, style: "normal" as const }));
