// Fundo padrão de todos os cartões: malha de hexágonos (tabuleiro de estratégia) sobre o preto, com o
// brilho da cor do cartão no topo. A malha é mais visível no topo e some em direção à base, para não
// competir com o texto. Cartões gerais usam o verde da marca; cartões de um jogo, a cor do jogo.
// Módulo puro (sem Node nem React): serve ao build dos PNGs, ao gerador do navegador e ao canvas da animação.

export const FUNDO_BASE = "#05090a";
export const VERDE_MARCA = "#1fa35a";

/** Raio do hexágono: um pouco maior no stories (vertical). */
export function raioHex(largura: number, altura: number) {
  return altura > largura ? 44 : 38;
}

function mistura(a: string, b: string, p: number) {
  const n = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(n(a, i) * (1 - p) + n(b, i) * p).toString(16).padStart(2, "0")).join("");
}

/** Cor do traço da malha: o verde-claro da marca no cartão geral; nos jogos, a cor do jogo clareada. */
export function linhaHex(cor: string) {
  return cor.toLowerCase() === VERDE_MARCA ? "#5dfc9a" : mistura(cor, "#ffffff", 0.45);
}

function hexagono(raio: number, cx = 0, cy = 0) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return [cx + raio * Math.cos(a), cy + raio * Math.sin(a)] as const;
  });
}

export function svgHexagonos(cor: string, largura: number, altura: number) {
  const raio = raioHex(largura, altura);
  const lw = Math.sqrt(3) * raio;
  const lh = 3 * raio;
  const d = `M${hexagono(raio - 2)
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join("L")}Z`;
  const brilho = ((altura * 0.38) / (largura * 0.85)).toFixed(3);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}"><defs><radialGradient id="b" cx="50%" cy="0%" r="60%" gradientTransform="scale(1 ${brilho})"><stop offset="0" stop-color="${cor}" stop-opacity=".32"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient><pattern id="h" width="${lw.toFixed(2)}" height="${lh}" patternUnits="userSpaceOnUse"><g fill="none" stroke="${linhaHex(cor)}" stroke-opacity=".09" stroke-width="2"><path transform="translate(${(lw / 2).toFixed(2)} ${raio})" d="${d}"/><path transform="translate(0 ${raio * 2.5})" d="${d}"/><path transform="translate(${lw.toFixed(2)} ${raio * 2.5})" d="${d}"/></g></pattern><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient><mask id="k"><rect width="${largura}" height="${altura}" fill="url(#m)"/></mask></defs><rect width="${largura}" height="${altura}" fill="${FUNDO_BASE}"/><rect width="${largura}" height="${altura}" fill="url(#b)"/><rect width="${largura}" height="${altura}" fill="url(#h)" mask="url(#k)"/></svg>`;
}

const cache = new Map<string, string>();

/** O fundo como data URI de SVG (o texto é ASCII, então btoa e Buffer dão o mesmo resultado). */
export function uriHexagonos(cor: string, largura: number, altura: number) {
  const chave = `${cor}|${largura}|${altura}`;
  let uri = cache.get(chave);
  if (!uri) {
    const svg = svgHexagonos(cor, largura, altura);
    const b64 = typeof btoa === "function" ? btoa(svg) : Buffer.from(svg).toString("base64");
    uri = `data:image/svg+xml;base64,${b64}`;
    cache.set(chave, uri);
  }
  return uri;
}

/** O mesmo fundo desenhado num canvas (animações em GIF/MP4). */
export function pintarHexagonos(ctx: CanvasRenderingContext2D, cor: string, W: number, H: number) {
  const raio = raioHex(W, H);
  ctx.fillStyle = FUNDO_BASE;
  ctx.fillRect(0, 0, W, H);
  // Brilho elíptico no topo, igual ao radialGradient do SVG (raio 60% da caixa, achatado na vertical).
  const k = (H * ((H * 0.38) / (W * 0.85))) / W;
  ctx.save();
  ctx.scale(1, k);
  const g = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, W * 0.6);
  g.addColorStop(0, cor + "52");
  g.addColorStop(1, cor + "00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H / k);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = linhaHex(cor);
  ctx.lineWidth = 2;
  const lw = Math.sqrt(3) * raio;
  for (let linha = 0; ; linha++) {
    const cy = raio + linha * 1.5 * raio;
    if (cy - raio > H) break;
    ctx.globalAlpha = 0.09 * (1 - 0.75 * Math.min(1, Math.max(0, cy / H)));
    const desloc = linha % 2 ? 0 : lw / 2;
    ctx.beginPath();
    for (let cx = desloc - lw; cx < W + lw; cx += lw) {
      const p = hexagono(raio - 2, cx, cy);
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < 6; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath();
    }
    ctx.stroke();
  }
  ctx.restore();
}
