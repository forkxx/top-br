// Warcraft III Reforged: ladder 1v1 do W3Champions (website-backend.w3champions.com).
// O endpoint não é documentado oficialmente. Cada liga devolve um pedaço do ladder, então a
// coleta percorre as ligas da temporada atual nos gateways Europa (20) e América (10),
// filtra quem tem país BR e calcula a posição mundial pelo MMR entre todas as contas lidas.

import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";
import { buscarJson, validar } from "../lib/http.ts";
import type { Fonte } from "./tipos.ts";

const BASE = "https://website-backend.w3champions.com/api";
const GATEWAYS = [20, 10];
const MODO_1V1 = 1;

const RACAS: Record<number, string> = { 0: "Aleatório", 1: "Humano", 2: "Orc", 4: "Elfo Noturno", 8: "Morto-vivo" };

interface ItemLadder {
  race?: number;
  player?: { mmr: number; wins: number; losses: number; name?: string };
  playersInfo?: { battleTag: string; countryCode?: string | null; location?: string | null }[];
}

interface Liga {
  id: number;
}

async function temporadaAtual(): Promise<number> {
  const temporadas = await buscarJson<{ id: number }[]>(`${BASE}/ladder/seasons`);
  validar(Array.isArray(temporadas) && temporadas.length > 0, "lista de temporadas vazia");
  return Math.max(...temporadas.map((t) => t.id));
}

/** Ligas de 1v1 de cada gateway na temporada; se o endpoint não responder, tenta de 0 a 30. */
async function ligas(temporada: number): Promise<Map<number, number[]>> {
  const mapa = new Map<number, number[]>();
  try {
    const c = await buscarJson<{ gateway: number; gameMode: number; leagues: Liga[] }[]>(
      `${BASE}/ladder/league-constellation?season=${temporada}`,
    );
    for (const g of c ?? []) {
      if (g.gameMode === MODO_1V1 && GATEWAYS.includes(g.gateway)) mapa.set(g.gateway, (g.leagues ?? []).map((l) => l.id));
    }
  } catch (erro) {
    console.warn(`  league-constellation falhou (${(erro as Error).message}); usando ligas 0 a 30`);
  }
  for (const g of GATEWAYS) if (!mapa.get(g)?.length) mapa.set(g, Array.from({ length: 31 }, (_, i) => i));
  return mapa;
}

function paisDe(info: NonNullable<ItemLadder["playersInfo"]>[number]) {
  const codigo = info.countryCode || info.location || null;
  return codigo ? codigo.toLowerCase() : null;
}

export const wc3: Fonte = {
  jogo: "wc3",
  nome: "W3Champions",
  modo: "1v1",
  async coletar(curadas) {
    const temporada = await temporadaAtual();
    const porConta = new Map<string, EntradaColetada>();
    for (const [gateway, ids] of await ligas(temporada)) {
      let vaziasSeguidas = 0;
      for (const liga of ids) {
        const itens = await buscarJson<ItemLadder[]>(
          `${BASE}/ladder/${liga}?gateWay=${gateway}&gameMode=${MODO_1V1}&season=${temporada}`,
          { pausaMs: 700 },
        );
        validar(Array.isArray(itens), `ladder ${liga} não é uma lista`);
        vaziasSeguidas = itens.length === 0 ? vaziasSeguidas + 1 : 0;
        if (vaziasSeguidas >= 3 && liga > 5) break;
        for (const item of itens) {
          const info = item.playersInfo?.[0];
          if (!info?.battleTag || !item.player || typeof item.player.mmr !== "number") continue;
          const chave = info.battleTag.toLowerCase();
          const antes = porConta.get(chave);
          // Quem joga com mais de uma raça aparece mais de uma vez: fica a de maior MMR.
          if (antes && antes.elo >= item.player.mmr) continue;
          porConta.set(chave, {
            idExterno: info.battleTag,
            nick: info.battleTag.split("#")[0],
            elo: item.player.mmr,
            posicaoMundial: null,
            vitorias: item.player.wins ?? 0,
            derrotas: item.player.losses ?? 0,
            pais: paisDe(info),
            faccao: RACAS[item.race ?? -1] ?? null,
            avatar: null,
          });
        }
      }
    }
    validar(porConta.size > 0, "nenhuma conta no ladder");
    const todas = [...porConta.values()].sort((a, b) => b.elo - a.elo);
    todas.forEach((e, i) => (e.posicaoMundial = i + 1));
    const curadasMin = new Set(curadas.map((c) => c.toLowerCase()));
    const entradas = todas.filter((e) => e.pais === "br" || curadasMin.has(e.idExterno.toLowerCase()));
    return { temporada: String(temporada), entradas };
  },
};
