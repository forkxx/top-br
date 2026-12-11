// Depois do `next build`: põe ao lado de cada PNG de cartão em out/cartoes uma cópia WebP
// (<nome>.webp), usada pelo Estúdio como prévia leve. A WebP vem do cache gravado por
// src/lib/png-cartao.ts (feita do desenho original, antes da paleta de 256 cores), indexada pelo
// hash do PNG final; se não estiver lá, é feita agora a partir do PNG.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, readdirSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { resumoCartoes } from "./resumo-cartoes.mjs";

const OUT = join(process.cwd(), "out", "cartoes");
const CACHE = join(process.cwd(), ".cache-cartoes");

function pngs(pasta, saida = []) {
  if (!existsSync(pasta)) return saida;
  for (const nome of readdirSync(pasta)) {
    const f = join(pasta, nome);
    if (statSync(f).isDirectory()) pngs(f, saida);
    else if (nome.endsWith(".png")) saida.push(f);
  }
  return saida;
}

const inicio = Date.now();
let doCache = 0;
let feitas = 0;
let bytesPng = 0;
let bytesWebp = 0;
const lista = pngs(OUT);
for (let i = 0; i < lista.length; i += 8) {
  await Promise.all(
    lista.slice(i, i + 8).map(async (png) => {
      const bytes = readFileSync(png);
      bytesPng += bytes.length;
      const destino = png.replace(/\.png$/, ".webp");
      const guardada = join(CACHE, `${createHash("sha1").update(bytes).digest("hex")}.webp`);
      if (existsSync(guardada)) {
        copyFileSync(guardada, destino);
        utimesSync(guardada, new Date(), new Date()); // usada neste build: fica no cache
        doCache++;
      } else {
        const webp = await sharp(bytes).webp({ quality: 90, effort: 2 }).toBuffer();
        writeFileSync(destino, webp);
        if (existsSync(CACHE)) writeFileSync(guardada, webp);
        feitas++;
      }
      bytesWebp += statSync(destino).size;
    }),
  );
}
const mb = (b) => (b / 1e6).toFixed(1).replace(".", ",");
console.log(
  `Cartões: ${lista.length} PNGs (${mb(bytesPng)} MB) e ${lista.length} WebPs (${mb(bytesWebp)} MB): ` +
    `${doCache} WebPs do cache, ${feitas} feitas agora, em ${((Date.now() - inicio) / 1000).toFixed(1)} s.`,
);
resumoCartoes();
