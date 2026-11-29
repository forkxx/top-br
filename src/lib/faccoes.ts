import { JOGOS } from "./jogos";
import type { JogoId } from "./tipos";

// Cores dos selos de raça, deus e civilização. Fixas para as raças do WC3 e do SC2 e por panteão no AoM;
// para os outros jogos, a cor sai da ordem da facção na lista do jogo.
const FIXAS: Record<string, string> = {
  Humano: "#3b82f6",
  Orc: "#dc2626",
  "Elfo Noturno": "#16a34a",
  "Morto-vivo": "#9333ea",
  "Aleatório": "#6b7280",
  // StarCraft II, nas cores dos ícones
  Terran: "#dc2626",
  Protoss: "#ca8a04",
  Zerg: "#9333ea",
};

const PALETA = [
  "#2563eb", "#dc2626", "#16a34a", "#d97706", "#9333ea", "#0891b2",
  "#db2777", "#65a30d", "#ea580c", "#4f46e5", "#0d9488", "#a16207",
];

// Deuses do AoM: a cor é a do panteão.
const PANTEOES: [string, string[]][] = [
  ["#2563eb", ["Zeus", "Hades", "Poseidon", "Deméter"]],
  ["#d97706", ["Rá", "Ísis", "Set"]],
  ["#dc2626", ["Thor", "Odin", "Loki", "Freyr"]],
  ["#0891b2", ["Kronos", "Oranos", "Gaia"]],
  ["#16a34a", ["Fuxi", "Nüwa", "Shennong"]],
  ["#db2777", ["Amaterasu", "Tsukuyomi", "Susanoo"]],
  ["#65a30d", ["Huitzilopochtli", "Tezcatlipoca", "Quetzalcóatl"]],
];
const DEUSES = new Map(PANTEOES.flatMap(([cor, deuses]) => deuses.map((d) => [d, cor] as const)));

/** A facção a exibir: a coletada nos jogos que mostram facção (WC3 e SC2), vazia nos demais. */
export function faccaoVisivel(jogoId: JogoId, faccao: string): string {
  return JOGOS.find((j) => j.id === jogoId)?.mostraFaccao ? faccao : "";
}

/**
 * No StarCraft II quem não tem foto ganha o ícone da raça no avatar, no lugar do "?" (e o ícone
 * pequeno ao lado do nick sai para não repetir). Devolve a raça, ou "" nos outros casos.
 */
export function racaNoLugarDaFoto(jogoId: JogoId, faccao: string, fotoUrl: string | null | undefined): string {
  return jogoId === "sc2" && !fotoUrl ? faccaoVisivel(jogoId, faccao) : "";
}

export function corDaFaccao(jogoId: JogoId, faccao: string): string {
  if (FIXAS[faccao]) return FIXAS[faccao];
  if (jogoId === "aom" && DEUSES.has(faccao)) return DEUSES.get(faccao)!;
  const lista = JOGOS.find((j) => j.id === jogoId)?.faccoes ?? [];
  let i = lista.indexOf(faccao);
  // Fora da lista do jogo: cor estável a partir do nome.
  if (i < 0) i = [...faccao].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return PALETA[i % PALETA.length];
}

/** Props de `raca` do Avatar a partir de uma linha do site (faccao já filtrada por faccaoVisivel). */
export function racaAvatar(jogoId: JogoId, l: { faccao: string; fotoUrl: string | null | undefined }) {
  const nome = racaNoLugarDaFoto(jogoId, l.faccao, l.fotoUrl);
  return nome ? { jogoId, nome } : null;
}
