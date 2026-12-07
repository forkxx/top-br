// Fotos da Steam (AoE2, AoE4 e AoM) vêm da fonte em três tamanhos, com o mesmo endereço e só o
// final trocado: "_medium.jpg" tem 64×64 px e "_full.jpg" tem 184×184 px. A versão média ficava
// borrada e pixelada na carta (retrato de 150 px, gerada em 2×, ou seja ampliada quase 5 vezes).
// O site usa sempre a maior, inclusive para os endereços já gravados nos dados.

const STEAM_MEDIA = /^(https:\/\/avatars(?:\.[a-z]+)?\.steamstatic\.com\/[0-9a-f]+)_medium\.jpg$/i;

/** Troca a foto média da Steam (64 px) pela grande (184 px). Outros endereços passam como estão. */
export function fotoGrande<T extends string | null | undefined>(url: T): T {
  if (!url) return url;
  const m = STEAM_MEDIA.exec(url);
  return (m ? `${m[1]}_full.jpg` : url) as T;
}
