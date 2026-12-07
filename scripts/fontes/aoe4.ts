// Age of Empires IV: API pública do aoe4world (https://aoe4world.com/api).
// O ranking 1v1 ranqueado (rm_solo) aceita filtro por país no servidor, então bastam
// poucas chamadas por coleta. As regras de uso pedem chamadas comedidas e User-Agent
// identificado, sem varrer a base inteira.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";
import { PASTA_DADOS } from "../lib/armazenamento.ts";
import { buscarJson, validar } from "../lib/http.ts";
import { TAMANHO_TOPO_MUNDIAL, nomeLegivel, type Fonte } from "./tipos.ts";

const BASE = "https://aoe4world.com/api/v0";
/** Páginas de 50 contas BR lidas por coleta (até 1.000; o laço para na primeira página incompleta). */
const PAGINAS = 20;
/** Quantas contas do topo têm a civilização principal consultada no perfil. */
const TOPO_COM_CIV = 100;
/** No máximo tantas consultas de perfil por coleta, renovando as mais antigas. */
const PERFIS_POR_COLETA = 10;
const DIAS_VALIDADE_CIV = 7;

export const CIVS_AOE4: Record<string, string> = {
  english: "Ingleses",
  french: "Franceses",
  holy_roman_empire: "Sacro Império",
  rus: "Rus",
  mongols: "Mongóis",
  chinese: "Chineses",
  delhi_sultanate: "Delhi",
  abbasid_dynasty: "Abássidas",
  ottomans: "Otomanos",
  malians: "Malineses",
  byzantines: "Bizantinos",
  japanese: "Japoneses",
  jeanne_darc: "Joana d'Arc",
  order_of_the_dragon: "Ordem do Dragão",
  zhu_xis_legacy: "Legado de Zhu Xi",
  ayyubids: "Aiúbidas",
  knights_templar: "Templários",
  house_of_lancaster: "Casa de Lancaster",
  golden_horde: "Horda Dourada",
  macedonian_dynasty: "Dinastia Macedônica",
  sengoku_daimyo: "Daimyo Sengoku",
  tughlaq_dynasty: "Dinastia Tughlaq",
  vikings: "Vikings",
  scots: "Escoceses",
};

interface JogadorLeaderboard {
  name: string;
  profile_id: number;
  avatars?: { small?: string; medium?: string; full?: string };
  country?: string | null;
  rating: number | null;
  rank: number | null;
  wins_count: number;
  losses_count: number;
}

interface RespostaLeaderboard {
  season?: number;
  players: JogadorLeaderboard[];
  total_count?: number;
}

interface CacheCivs {
  [profileId: string]: { faccao: string | null; em: string };
}

const ARQ_CACHE = join(PASTA_DADOS, "cache", "aoe4-civilizacoes.json");

function urlAvatar(a: JogadorLeaderboard["avatars"]) {
  // A grande (184 px): a média (64 px) fica borrada na carta.
  const url = a?.full || a?.medium || a?.small;
  // O aoe4world devolve uma imagem genérica para quem não tem foto: melhor mostrar as iniciais.
  if (!url || url.includes("missing_avatar")) return null;
  return url.startsWith("//") ? `https:${url}` : url;
}

export function paraEntrada(p: JogadorLeaderboard, faccao: string | null): EntradaColetada | null {
  if (typeof p.rating !== "number") return null;
  return {
    idExterno: String(p.profile_id),
    nick: p.name,
    elo: p.rating,
    posicaoMundial: typeof p.rank === "number" ? p.rank : null,
    vitorias: p.wins_count ?? 0,
    derrotas: p.losses_count ?? 0,
    pais: p.country ? p.country.toLowerCase() : null,
    faccao,
    avatar: urlAvatar(p.avatars),
  };
}

export async function leaderboard(params: Record<string, string>): Promise<RespostaLeaderboard> {
  const qs = new URLSearchParams(params).toString();
  const r = await buscarJson<RespostaLeaderboard>(`${BASE}/leaderboards/rm_solo?${qs}`);
  validar(r && Array.isArray(r.players), "leaderboard sem 'players'");
  return r;
}

/** Busca no ranking as contas indicadas por profile_id (até 50 por chamada). */
export async function porIds(ids: string[], extra: Record<string, string> = {}) {
  const jogadores: JogadorLeaderboard[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const r = await leaderboard({ profile_id: ids.slice(i, i + 50).join(","), ...extra });
    jogadores.push(...r.players);
  }
  return jogadores;
}

function lerCache(): CacheCivs {
  return existsSync(ARQ_CACHE) ? (JSON.parse(readFileSync(ARQ_CACHE, "utf8")) as CacheCivs) : {};
}

async function civPrincipal(profileId: string): Promise<string | null> {
  const p = await buscarJson<{ modes?: Record<string, { civilizations?: { civilization: string; pick_rate: number; games_count: number }[] }> }>(
    `${BASE}/players/${profileId}`,
  );
  // O ranqueado solo primeiro; sem partidas nele, usa o ELO 1v1 ou a partida rápida 1v1.
  const modos = p.modes ?? {};
  const civs = [modos.rm_solo, modos.rm_1v1_elo, modos.qm_1v1].map((m) => m?.civilizations ?? []).find((c) => c.length > 0) ?? [];
  if (civs.length === 0) return null;
  const top = civs.slice().sort((a, b) => b.games_count - a.games_count || b.pick_rate - a.pick_rate)[0];
  return CIVS_AOE4[top.civilization] ?? nomeLegivel(top.civilization);
}

/** Atualiza a civilização principal de algumas contas do topo por coleta, guardando em cache. */
async function atualizarCivs(ids: string[]): Promise<CacheCivs> {
  const cache = lerCache();
  const limite = Date.now() - DIAS_VALIDADE_CIV * 86_400_000;
  const pendentes = ids
    .filter((id) => !cache[id] || new Date(cache[id].em).getTime() < limite)
    .sort((a, b) => (cache[a]?.em ?? "").localeCompare(cache[b]?.em ?? ""))
    .slice(0, PERFIS_POR_COLETA);
  for (const id of pendentes) {
    try {
      cache[id] = { faccao: await civPrincipal(id), em: new Date().toISOString() };
    } catch (erro) {
      console.warn(`  civilização de ${id} não veio: ${(erro as Error).message}`);
    }
  }
  mkdirSync(join(PASTA_DADOS, "cache"), { recursive: true });
  writeFileSync(ARQ_CACHE, JSON.stringify(cache, null, 2) + "\n");
  return cache;
}

export const aoe4: Fonte = {
  jogo: "aoe4",
  nome: "aoe4world",
  modo: "rm_solo",
  async coletar(curadas) {
    const jogadores: JogadorLeaderboard[] = [];
    let temporada: string | null = null;
    let totalBr: number | null = null;
    for (let pagina = 1; pagina <= PAGINAS; pagina++) {
      const r = await leaderboard({ country: "br", page: String(pagina) });
      if (r.season !== undefined) temporada = String(r.season);
      // Total de contas BR no rm_solo, que a API informa com o filtro por país (a coleta lê só as primeiras páginas).
      if (pagina === 1 && typeof r.total_count === "number" && Number.isFinite(r.total_count)) totalBr = r.total_count;
      jogadores.push(...r.players);
      if (r.players.length < 50) break;
    }
    validar(jogadores.length > 0, "nenhuma conta BR no ranking");
    const vistos = new Set(jogadores.map((p) => String(p.profile_id)));
    const faltando = curadas.filter((id) => !vistos.has(id));
    if (faltando.length) jogadores.push(...(await porIds(faltando)));

    const ordenados = jogadores.filter((p) => typeof p.rating === "number").sort((a, b) => b.rating! - a.rating!);
    const cache = await atualizarCivs(ordenados.slice(0, TOPO_COM_CIV).map((p) => String(p.profile_id)));
    const entradas = ordenados
      .map((p) => paraEntrada(p, cache[String(p.profile_id)]?.faccao ?? null))
      .filter((e): e is EntradaColetada => e !== null);
    // Top mundial: a primeira página do ranking sem filtro de país (uma chamada a mais por coleta).
    // A civilização só entra se já estiver no cache; no AoE4 ela não aparece nos cartões.
    let topoMundial: { entradas: EntradaColetada[] } | null = null;
    try {
      const r = await leaderboard({ page: "1" });
      const topo = r.players
        .filter((p) => typeof p.rating === "number" && typeof p.rank === "number")
        .sort((a, b) => a.rank! - b.rank!)
        .slice(0, TAMANHO_TOPO_MUNDIAL)
        .map((p) => paraEntrada(p, cache[String(p.profile_id)]?.faccao ?? null))
        .filter((e): e is EntradaColetada => e !== null);
      topoMundial = { entradas: topo };
    } catch (erro) {
      console.warn(`  top mundial não veio: ${(erro as Error).message}`);
    }
    return { temporada, entradas, topoMundial, totalBr };
  },
};
