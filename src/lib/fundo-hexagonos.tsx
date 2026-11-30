// Fundo do cartão "Relatório do dia": malha de hexágonos (tabuleiro de estratégia) sobre o preto,
// com o brilho verde da marca no topo. A malha é mais visível no topo e some em direção à base,
// para não competir com o texto dos painéis.
import type { FormatoCartao } from "./cartoes-config";

const BASE = "#05090a";
const VERDE = "#1fa35a";
const LINHA = "#5dfc9a";

function hexagono(raio: number) {
  const pontos = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(raio * Math.cos(a)).toFixed(1)},${(raio * Math.sin(a)).toFixed(1)}`;
  });
  return `M${pontos.join("L")}Z`;
}

function svgHexagonos(largura: number, altura: number, raio: number) {
  const lw = Math.sqrt(3) * raio;
  const lh = 3 * raio;
  const d = hexagono(raio - 2);
  const brilho = ((altura * 0.38) / (largura * 0.85)).toFixed(3);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}">
<defs>
<radialGradient id="b" cx="50%" cy="0%" r="60%" gradientTransform="scale(1 ${brilho})"><stop offset="0" stop-color="${VERDE}" stop-opacity=".32"/><stop offset="1" stop-color="${VERDE}" stop-opacity="0"/></radialGradient>
<pattern id="h" width="${lw.toFixed(2)}" height="${lh}" patternUnits="userSpaceOnUse"><g fill="none" stroke="${LINHA}" stroke-opacity=".09" stroke-width="2"><path transform="translate(${(lw / 2).toFixed(2)} ${raio})" d="${d}"/><path transform="translate(0 ${raio * 2.5})" d="${d}"/><path transform="translate(${lw.toFixed(2)} ${raio * 2.5})" d="${d}"/></g></pattern>
<linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity=".25"/></linearGradient>
<mask id="k"><rect width="${largura}" height="${altura}" fill="url(#m)"/></mask>
</defs>
<rect width="${largura}" height="${altura}" fill="${BASE}"/>
<rect width="${largura}" height="${altura}" fill="url(#b)"/>
<rect width="${largura}" height="${altura}" fill="url(#h)" mask="url(#k)"/>
</svg>`;
}

const cache = new Map<string, string>();

export function FundoHexagonos({ formato, largura, altura }: { formato: FormatoCartao; largura: number; altura: number }) {
  const raio = formato === "stories" ? 44 : 38;
  const chave = `${largura}x${altura}x${raio}`;
  if (!cache.has(chave)) cache.set(chave, `data:image/svg+xml;base64,${Buffer.from(svgHexagonos(largura, altura, raio)).toString("base64")}`);
  const box = { display: "flex", position: "absolute", left: 0, top: 0, width: largura, height: altura } as const;
  const faixa = 14 * (formato === "feed" ? 1 : formato === "stories" ? 1.25 : 1.1);
  return (
    <div style={box}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={cache.get(chave)} width={largura} height={altura} style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ ...box, height: faixa, background: VERDE }} />
    </div>
  );
}
