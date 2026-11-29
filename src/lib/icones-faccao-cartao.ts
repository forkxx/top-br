import { readFileSync } from "node:fs";
import { join } from "node:path";
import { arquivoFaccao } from "./icones-faccao";
import type { JogoId } from "./tipos";

// Ícones das raças para os PNGs, embutidos como data URI a partir de public/icones/racas.
// Se um arquivo faltar ou não abrir, o cartão usa o desenho de reserva.

const pasta = join(process.cwd(), "public/icones/racas");
const cache = new Map<string, string | null>();

export function iconeFaccaoCartao(jogoId: JogoId, nome: string): string | null {
  const chave = `${jogoId}:${nome}`;
  if (!cache.has(chave)) {
    let dado: string | null = null;
    const arq = arquivoFaccao(jogoId, nome);
    if (arq) {
      try {
        const bytes = readFileSync(join(pasta, `${arq}.png`));
        const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
        if (png) dado = `data:image/png;base64,${bytes.toString("base64")}`;
      } catch {
        dado = null;
      }
    }
    cache.set(chave, dado);
  }
  return cache.get(chave) ?? null;
}
