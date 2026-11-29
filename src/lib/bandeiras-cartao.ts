import { readFileSync } from "node:fs";
import { join } from "node:path";

// Bandeiras dos países para os PNGs (top 15 internacional). Vêm do pacote flag-icons (MIT),
// instalado pelo npm, em SVG 4:3, já embutidas como data URI: o gerador de imagem não busca nada
// pela internet. Código que não é de país (ou arquivo que falte) devolve null e o cartão mostra a sigla.

const pasta = join(process.cwd(), "node_modules/flag-icons/flags/4x3");
const cache = new Map<string, string | null>();

export function bandeiraCartao(pais: string): string | null {
  const codigo = pais.toLowerCase();
  if (!/^[a-z]{2}$/.test(codigo)) return null;
  if (!cache.has(codigo)) {
    let dado: string | null = null;
    try {
      const svg = readFileSync(join(pasta, `${codigo}.svg`));
      if (svg.includes("<svg")) dado = `data:image/svg+xml;base64,${svg.toString("base64")}`;
    } catch {
      dado = null;
    }
    cache.set(codigo, dado);
  }
  return cache.get(codigo) ?? null;
}
