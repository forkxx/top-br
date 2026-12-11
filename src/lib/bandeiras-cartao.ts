import { readFileSync } from "node:fs";
import { join } from "node:path";

// Bandeiras dos países para os PNGs (top 15 internacional). Vêm do pacote flag-icons (MIT),
// instalado pelo npm, em SVG 4:3, já embutidas como data URI: o gerador de imagem não busca nada
// pela internet. Código que não é de país (ou arquivo que falte) devolve null e o cartão mostra a sigla.
// O SVG do pacote só traz viewBox; aqui ele ganha largura e altura (640 × 480) para o canvas do navegador
// (animação) desenhar a bandeira nítida no tamanho pedido (sem isso o Firefox não desenha e o Chrome pode borrar).

const pasta = join(process.cwd(), "node_modules/flag-icons/flags/4x3");
const cache = new Map<string, string | null>();

export function bandeiraCartao(pais: string): string | null {
  const codigo = pais.toLowerCase();
  if (!/^[a-z]{2}$/.test(codigo)) return null;
  if (!cache.has(codigo)) {
    let dado: string | null = null;
    try {
      let svg = readFileSync(join(pasta, `${codigo}.svg`), "utf8");
      if (svg.includes("<svg")) {
        if (!/<svg[^>]*\swidth=/.test(svg)) svg = svg.replace("<svg", '<svg width="640" height="480" preserveAspectRatio="xMidYMid slice"');
        dado = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
      }
    } catch {
      dado = null;
    }
    cache.set(codigo, dado);
  }
  return cache.get(codigo) ?? null;
}
