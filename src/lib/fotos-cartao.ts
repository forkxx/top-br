// Fotos dos cartões. O gerador de imagem (Satori) busca cada <img> pela internet durante o
// build, e uma foto fora do ar ou num formato que ele não lê derrubaria a publicação.
// Por isso as fotos de um jogo são conferidas antes: só entram as que respondem com PNG ou
// JPEG de verdade, já embutidas no cartão; as outras viram o ícone de interrogação.

import { CONTAS, JOGADORES } from "./dados";
import type { JogoId } from "./tipos";

const prontas = new Map<string, Promise<string | null>>();
const resolvidas = new Map<string, string | null>();

async function baixar(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const bytes = Buffer.from(await r.arrayBuffer());
    if (bytes.length > 2_000_000) return null;
    const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!png && !jpeg) return null;
    return `data:image/${png ? "png" : "jpeg"};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

function conferir(url: string) {
  let p = prontas.get(url);
  if (!p) {
    p = baixar(url).then((d) => {
      resolvidas.set(url, d);
      return d;
    });
    prontas.set(url, p);
  }
  return p;
}

/** Confere (uma vez por build) as fotos de todos os jogadores de um jogo. */
export async function prepararFotos(jogoId: JogoId) {
  const ids = new Set(CONTAS.filter((c) => c.jogoId === jogoId).map((c) => c.jogadorId));
  const urls = [...new Set(JOGADORES.filter((j) => ids.has(j.id) && j.fotoUrl).map((j) => j.fotoUrl!))];
  for (let i = 0; i < urls.length; i += 16) await Promise.all(urls.slice(i, i + 16).map(conferir));
}

/** Foto já conferida, pronta para o cartão; null se não carregou ou não foi conferida. */
export function fotoPronta(url: string | null): string | null {
  return url ? (resolvidas.get(url) ?? null) : null;
}

/** Confere (uma vez por build) uma lista de fotos avulsas, como as do top 15 internacional. */
export async function prepararFotosAvulsas(lista: (string | null)[]) {
  const urls = [...new Set(lista.filter((u): u is string => !!u))];
  for (let i = 0; i < urls.length; i += 16) await Promise.all(urls.slice(i, i + 16).map(conferir));
}
