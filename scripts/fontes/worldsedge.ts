// API comunitária da World's Edge (aoe-api.worldsedgelink.com), a mesma que o jogo usa.
// Não é documentada oficialmente; a referência é o wiki do LibreMatch
// (https://librematch.github.io/wiki/reference). O ranking não filtra por país, então a
// coleta lê o topo do ranking mundial e filtra os brasileiros aqui. Contas da lista curada
// que estiverem abaixo do corte são buscadas uma a uma com GetPersonalStat.

import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";
import { buscarJson, validar } from "../lib/http.ts";
import { completarPerfis } from "./perfis-worldsedge.ts";
import { TAMANHO_TOPO_MUNDIAL, type ResultadoFonte } from "./tipos.ts";

export const BASE_AOE = "https://aoe-api.worldsedgelink.com/community/leaderboard";
const POR_PAGINA = 200;

interface Membro {
  profile_id: number;
  alias: string;
  /** Identificador da plataforma: "/steam/<id>" ou "/xboxlive/<id>". */
  name?: string;
  personal_statgroup_id: number;
  country?: string;
}

interface Estatistica {
  statgroup_id: number;
  leaderboard_id: number;
  wins: number;
  losses: number;
  rank: number;
  rating: number;
}

interface Resposta {
  result?: { code: number; message: string };
  statGroups?: { id: number; members: Membro[] }[];
  leaderboardStats?: Estatistica[];
  rankTotal?: number;
}

function juntar(r: Resposta, leaderboardId: number, nomes: Map<string, string>): EntradaColetada[] {
  const membros = new Map<number, Membro>();
  for (const g of r.statGroups ?? []) for (const m of g.members ?? []) {
    membros.set(g.id, m);
    if (m.name) nomes.set(String(m.profile_id), m.name);
  }
  const entradas: EntradaColetada[] = [];
  for (const s of r.leaderboardStats ?? []) {
    if (s.leaderboard_id !== leaderboardId) continue;
    const m = membros.get(s.statgroup_id);
    if (!m || typeof s.rating !== "number") continue;
    entradas.push({
      idExterno: String(m.profile_id),
      nick: m.alias,
      elo: s.rating,
      posicaoMundial: s.rank > 0 ? s.rank : null,
      vitorias: s.wins ?? 0,
      derrotas: s.losses ?? 0,
      pais: m.country ? m.country.toLowerCase() : null,
      faccao: null,
      avatar: null,
    });
  }
  return entradas;
}

export async function coletarWorldsEdge(opcoes: {
  title: string;
  leaderboardId: number;
  /** Quantas posições do topo mundial são lidas por coleta. */
  topo: number;
  curadas: string[];
  /** Endereço da API (padrão: o do AoE2). */
  base?: string;
  /** Nome do jogo no cache de fotos e civilizações (dados/cache/<jogo>-perfis.json). */
  jogo: string;
  /**
   * Contas BR já vistas abaixo do corte (numa leitura completa anterior), buscadas uma a uma com
   * GetPersonalStat como as curadas, mas só ficam se ainda tiverem país BR.
   */
  extrasBr?: string[];
}): Promise<ResultadoFonte & { brasileirosAbaixoDoCorte: string[]; rankTotal: number | null }> {
  const { title, leaderboardId, topo, curadas, base: BASE = BASE_AOE, jogo, extrasBr = [] } = opcoes;
  let rankTotal: number | null = null;
  const todas: EntradaColetada[] = [];
  const nomes = new Map<string, string>();
  for (let start = 1; start <= topo; start += POR_PAGINA) {
    const r = await buscarJson<Resposta>(
      `${BASE}/getLeaderBoard2?leaderboard_id=${leaderboardId}&title=${title}&sortBy=1&start=${start}&count=${POR_PAGINA}`,
    );
    validar(r?.result?.code === 0, `getLeaderBoard2 respondeu ${JSON.stringify(r?.result)}`);
    if (typeof r.rankTotal === "number") rankTotal = r.rankTotal;
    const pagina = juntar(r, leaderboardId, nomes);
    todas.push(...pagina);
    if (pagina.length < POR_PAGINA || (r.rankTotal && start + POR_PAGINA > r.rankTotal)) break;
  }
  validar(todas.length > 0, "ranking vazio");
  const brasileiros = todas.filter((e) => e.pais === "br");
  const vistos = new Set(brasileiros.map((e) => e.idExterno));
  const porId = new Map(todas.map((e) => [e.idExterno, e]));
  const faltando: string[] = [];
  const curadasSet = new Set(curadas);
  for (const id of [...curadas, ...extrasBr]) {
    if (vistos.has(id)) continue;
    const ja = porId.get(id);
    if (ja) {
      if (curadasSet.has(id) || ja.pais === "br") brasileiros.push(ja);
      vistos.add(id);
    } else if (!faltando.includes(id)) faltando.push(id);
  }
  for (let i = 0; i < faltando.length; i += 50) {
    const ids = faltando.slice(i, i + 50).map(Number).filter(Number.isFinite);
    const r = await buscarJson<Resposta>(`${BASE}/GetPersonalStat?title=${title}&profile_ids=${encodeURIComponent(JSON.stringify(ids))}`);
    brasileiros.push(...juntar(r, leaderboardId, nomes).filter((e) => curadasSet.has(e.idExterno) || e.pais === "br"));
  }
  brasileiros.sort((a, b) => b.elo - a.elo);
  await completarPerfis({ jogo, base: BASE, title, entradas: brasileiros, nomes });
  // Top mundial (qualquer país): as primeiras posições do ranking já lido, com foto e civilização
  // pelo mesmo cache. Se os perfis falharem, o top sai mesmo assim, sem foto.
  const topoMundial = todas
    .filter((e) => e.posicaoMundial !== null)
    .sort((a, b) => a.posicaoMundial! - b.posicaoMundial!)
    .slice(0, TAMANHO_TOPO_MUNDIAL)
    .map((e) => ({ ...e }));
  try {
    await completarPerfis({ jogo, base: BASE, title, entradas: topoMundial, nomes });
  } catch (erro) {
    console.warn(`  perfis do top mundial não vieram: ${(erro as Error).message}`);
  }
  // Brasileiros desta leitura que ficaram abaixo do corte normal (usado pela leitura completa diária do AoE2).
  const brasileirosAbaixoDoCorte = todas.filter((e) => e.pais === "br").map((e) => e.idExterno);
  return { temporada: null, entradas: brasileiros, topoMundial: { entradas: topoMundial }, brasileirosAbaixoDoCorte, rankTotal };
}
