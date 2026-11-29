import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { JogoId } from "./tipos";

// Ícones dos jogos para os PNGs. O gerador de imagem (Satori) não lê WebP, então os cartões
// usam as cópias em PNG de assets/icones-jogos, já embutidas como data URI. Se um arquivo
// faltar ou não abrir, o cartão sai só com o título, sem derrubar a publicação.

const pasta = join(process.cwd(), "assets/icones-jogos");
const cache = new Map<JogoId, string | null>();

export function iconeJogoCartao(id: JogoId): string | null {
  if (!cache.has(id)) {
    let dado: string | null = null;
    try {
      const bytes = readFileSync(join(pasta, `${id}.png`));
      const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
      if (png) dado = `data:image/png;base64,${bytes.toString("base64")}`;
    } catch {
      dado = null;
    }
    cache.set(id, dado);
  }
  return cache.get(id) ?? null;
}
