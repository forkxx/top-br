import { JOGOS } from "./jogos";
import type { JogoId } from "./tipos";

// Cores dos selos de raça, deus e civilização. Fixas para as raças do WC3;
// para os outros jogos, a cor sai da ordem da facção na lista do jogo.
const FIXAS: Record<string, string> = {
  Humano: "#3b82f6",
  Orc: "#dc2626",
  "Elfo Noturno": "#16a34a",
  "Morto-vivo": "#9333ea",
  "Aleatório": "#6b7280",
};

const PALETA = [
  "#2563eb", "#dc2626", "#16a34a", "#d97706", "#9333ea", "#0891b2",
  "#db2777", "#65a30d", "#ea580c", "#4f46e5", "#0d9488", "#a16207",
];

export function corDaFaccao(jogoId: JogoId, faccao: string): string {
  if (FIXAS[faccao]) return FIXAS[faccao];
  const lista = JOGOS.find((j) => j.id === jogoId)?.faccoes ?? [];
  const i = Math.max(0, lista.indexOf(faccao));
  return PALETA[i % PALETA.length];
}
