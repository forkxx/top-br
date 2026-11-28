// Moldura da carta colecionável conforme a posição: ouro, prata e bronze no pódio,
// a cor do jogo para os demais. Módulo puro, usado pelo site e pelos PNGs.

export interface TierCarta {
  id: "ouro" | "prata" | "bronze" | "jogo";
  nome: string;
  claro: string;
  cor: string;
  escuro: string;
  /** Texto sobre o selo da posição. */
  texto: string;
}

export function misturar(hex: string, com: string, p: number) {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(com.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((a >> s) & 255) * (1 - p) + ((b >> s) & 255) * p));
  return `#${c.map((x) => x.toString(16).padStart(2, "0")).join("")}`;
}

export function tierDaCarta(posicao: number, corJogo: string, textoJogo: string): TierCarta {
  if (posicao === 1) return { id: "ouro", nome: "Ouro", claro: "#fff1a8", cor: "#e0a21b", escuro: "#7a4c00", texto: "#2a1a00" };
  if (posicao === 2) return { id: "prata", nome: "Prata", claro: "#f4f6f8", cor: "#aab4bf", escuro: "#4c5661", texto: "#161b20" };
  if (posicao === 3) return { id: "bronze", nome: "Bronze", claro: "#f6c79b", cor: "#b0733a", escuro: "#4e2a0f", texto: "#1f1006" };
  return {
    id: "jogo",
    nome: "",
    claro: misturar(corJogo, "#ffffff", 0.55),
    cor: corJogo,
    escuro: misturar(corJogo, "#000000", 0.6),
    texto: textoJogo,
  };
}
