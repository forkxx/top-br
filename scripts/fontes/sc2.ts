// StarCraft II: ladder da CBSC2 (Circuito Brasileiro de StarCraft II), www.cecesports.com/cbsc2/ladder.
// A página é um app Next.js que lê tudo de um JSON público, sem chave: GET /api/ladder.
// Conferido em 29/11/2026: sem robots.txt; os termos de uso permitem usar o conteúdo sem fins
// comerciais indevidos. A plataforma atualiza o MMR de hora em hora (campo updatedAt).
//
// Cada item é uma conta/raça de um usuário inscrito ("Join the Ranking", login pela Battle.net):
//   { id, race, mmr, league, userId, createdAt, updatedAt, user: { name } }
// Não vem id da Battle.net, vitórias/derrotas, posição mundial nem foto. Um mesmo usuário aparece
// uma vez por raça ou conta; aqui fica a entrada de maior MMR de cada usuário, como nos outros jogos.
// Todos são da comunidade brasileira inscrita na CBSC2, então entram com país BR.

import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";
import { buscarJson, validar } from "../lib/http.ts";
import type { Fonte } from "./tipos.ts";
import { topoMundialSc2Pulse } from "./sc2pulse.ts";

const URL_LADDER = "https://www.cecesports.com/api/ladder";

/** Prefixo do idExterno: deixa claro que é o id de usuário da CBSC2 (não do SC2Pulse). */
export const PREFIXO_CBSC2 = "cbsc2-";

const RACAS: Record<string, string> = { terran: "Terran", zerg: "Zerg", protoss: "Protoss", random: "Aleatório" };
const LIGAS: Record<string, string> = {
  bronze: "Bronze", silver: "Prata", gold: "Ouro", platinum: "Platina", diamond: "Diamante", master: "Mestre", grandmaster: "Grão-Mestre",
};

interface ItemLadder {
  id: string;
  race?: string | null;
  mmr: number;
  league?: string | null;
  userId: string;
  updatedAt?: string;
  user?: { name?: string | null } | null;
}

export const sc2: Fonte = {
  jogo: "sc2",
  nome: "CBSC2",
  modo: "1v1",
  async coletar(curadas) {
    const itens = await buscarJson<ItemLadder[]>(URL_LADDER);
    validar(Array.isArray(itens) && itens.length > 0, "ladder vazia ou não é uma lista");
    validar(itens.every((i) => typeof i.mmr === "number" && typeof i.userId === "string"), "item sem mmr ou userId");

    const melhor = new Map<string, ItemLadder>();
    for (const i of itens) {
      const antes = melhor.get(i.userId);
      if (!antes || antes.mmr < i.mmr) melhor.set(i.userId, i);
    }

    const entradas: (EntradaColetada & { liga: string | null })[] = [...melhor.values()]
      .sort((a, b) => b.mmr - a.mmr)
      .map((i) => ({
        idExterno: `${PREFIXO_CBSC2}${i.userId}`,
        nick: (i.user?.name ?? "").trim() || "Sem nome",
        elo: i.mmr,
        posicaoMundial: null,
        vitorias: 0,
        derrotas: 0,
        pais: "br",
        faccao: RACAS[(i.race ?? "").toLowerCase()] ?? null,
        avatar: null,
        liga: LIGAS[(i.league ?? "").toLowerCase()] ?? null,
      }));

    const ids = new Set(entradas.map((e) => e.idExterno.toLowerCase()));
    for (const conta of curadas) {
      if (!ids.has(conta.toLowerCase())) console.warn(`  conta curada fora da ladder da CBSC2 (use "${PREFIXO_CBSC2}<userId>"): ${conta}`);
    }

    console.log(`  ${itens.length} entradas na ladder, ${entradas.length} usuários`);
    // Top mundial pelo SC2Pulse (a CBSC2 só tem brasileiros). Se falhar, a coleta BR segue.
    let topoMundial = null;
    try {
      topoMundial = { fonte: "SC2Pulse", ...(await topoMundialSc2Pulse()) };
    } catch (erro) {
      console.warn(`  top mundial (SC2Pulse) não veio: ${(erro as Error).message}`);
    }
    return { temporada: null, entradas, topoMundial };
  },
};
