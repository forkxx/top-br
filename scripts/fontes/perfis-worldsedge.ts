// Foto e civilização (ou deus) das contas do AoE2 e do AoM, pela mesma API da World's Edge.
// - Foto: /community/external/proxysteamuserrequest, que o próprio jogo usa para repassar o
//   GetPlayerSummaries da Steam. Devolve a URL do avatar Steam (avatars.steamstatic.com), que o
//   site usa direto da fonte, sem baixar nem hospedar a imagem. Contas Xbox não têm foto.
// - Civilização/deus: a mais usada nas partidas 1v1 do getRecentMatchHistory. O número da
//   civilização vira nome pela lista `races` do getAvailableLeaderboards do próprio jogo.
// Referência dos endpoints: https://librematch.github.io/wiki/reference (não há documentação oficial).
// As duas consultas ficam em cache (dados/cache/<jogo>-perfis.json) e só algumas contas são
// renovadas por coleta, começando pelas de maior ELO, para não sobrecarregar a API.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";
import { PASTA_DADOS } from "../lib/armazenamento.ts";
import { buscarJson, ErroDefinitivo } from "../lib/http.ts";
import { nomeLegivel } from "./tipos.ts";

const DIAS_VALIDADE = 7;
/** Contas com foto renovada por coleta (10 por chamada). */
const FOTOS_POR_COLETA = 100;
/** Contas com civilização renovada por coleta (5 por chamada). */
const CIVS_POR_COLETA = 60;
/** Avatar padrão da Steam (o ponto de interrogação): conta como sem foto. */
const AVATAR_PADRAO_STEAM = "fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb";

interface ItemCache {
  avatar?: string | null;
  avatarEm?: string;
  faccao?: string | null;
  /** Número da civilização na API, guardado para conferência. */
  civId?: number | null;
  faccaoEm?: string;
}
type Cache = Record<string, ItemCache>;

// Nomes em português. A chave é o nome que a API devolve, em minúsculas e sem espaços.
const PT: Record<string, string> = {
  // Age of Empires II
  armenians: "Armênios", aztecs: "Astecas", aztec: "Astecas", bengalis: "Bengalis", berbers: "Berberes",
  bohemians: "Boêmios", britons: "Britões", bulgarians: "Búlgaros", burgundians: "Borgonheses", burmese: "Birmaneses",
  byzantines: "Bizantinos", celts: "Celtas", chinese: "Chineses", cumans: "Cumanos", dravidians: "Drávidas",
  ethiopians: "Etíopes", franks: "Francos", georgians: "Georgianos", goths: "Godos", gurjaras: "Gurjaras",
  huns: "Hunos", incas: "Incas", indians: "Hindustanis", hindustanis: "Hindustanis", italians: "Italianos",
  japanese: "Japoneses", khmer: "Khmer", koreans: "Coreanos", lithuanians: "Lituanos", magyars: "Magiares",
  malay: "Malaios", malians: "Malineses", mayans: "Maias", maya: "Maias", mongols: "Mongóis", persians: "Persas",
  poles: "Poloneses", portuguese: "Portugueses", romans: "Romanos", saracens: "Sarracenos", sicilians: "Sicilianos",
  slavs: "Eslavos", spanish: "Espanhóis", tatars: "Tártaros", teutons: "Teutônicos", turks: "Turcos",
  vietnamese: "Vietnamitas", vikings: "Vikings", achaemenids: "Aquemênidas", athenians: "Atenienses",
  spartans: "Espartanos", shu: "Shu", wu: "Wu", wei: "Wei", jurchens: "Jurchens", khitans: "Khitans",
  macedonians: "Macedônios", thracians: "Trácios", puru: "Puru", muisca: "Muíscas", mapuche: "Mapuches",
  tupi: "Tupis", saxons: "Saxões", varangians: "Varangianos", danes: "Dinamarqueses",
  // Age of Mythology (deuses maiores)
  zeus: "Zeus", hades: "Hades", poseidon: "Poseidon", ra: "Rá", isis: "Ísis", set: "Set", thor: "Thor",
  odin: "Odin", loki: "Loki", freyr: "Freyr", kronos: "Kronos", oranos: "Oranos", gaia: "Gaia",
  demeter: "Deméter", fuxi: "Fuxi", nuwa: "Nüwa", shennong: "Shennong", amaterasu: "Amaterasu",
  tsukuyomi: "Tsukuyomi", susanoo: "Susanoo", huitzilopochtli: "Huitzilopochtli", tezcatlipoca: "Tezcatlipoca",
  quetzalcoatl: "Quetzalcóatl",
};

/**
 * Deuses do AoM pelo número da API, para o caso de a lista `races` não vir.
 * Confirmados de 1 a 13 (mesma tabela do aom-world, projeto aberto que lê essa API);
 * números maiores ficam sem nome em vez de serem adivinhados.
 */
const DEUSES_AOM: Record<number, string> = {
  1: "Zeus", 2: "Hades", 3: "Poseidon", 4: "Rá", 5: "Ísis", 6: "Set", 7: "Thor",
  8: "Odin", 9: "Loki", 10: "Kronos", 11: "Oranos", 12: "Gaia", 13: "Freyr",
};

function emPortugues(nome: string) {
  const chave = nome.toLowerCase().replace(/[^a-z]/g, "");
  return PT[chave] ?? nomeLegivel(nome);
}

interface Membro {
  profile_id: number;
  civilization_id?: number | null;
  race_id?: number | null;
}

interface Partida {
  matchhistoryreportresults?: Membro[];
  matchhistorymember?: Membro[];
}

async function tabelaCivs(base: string, title: string): Promise<Map<number, string>> {
  const mapa = new Map<number, string>();
  try {
    const r = await buscarJson<{ races?: { id: number; name: string }[] }>(`${base}/getAvailableLeaderboards?title=${title}`);
    for (const c of r.races ?? []) if (typeof c.id === "number" && c.name) mapa.set(c.id, emPortugues(c.name));
  } catch (erro) {
    console.warn(`  lista de civilizações não veio: ${(erro as Error).message}`);
  }
  if (mapa.size === 0 && title === "athens") for (const [id, nome] of Object.entries(DEUSES_AOM)) mapa.set(Number(id), nome);
  return mapa;
}

/** Civilização mais usada por cada conta pedida, nas partidas 1v1 recentes. */
async function civsMaisUsadas(base: string, title: string, ids: string[]): Promise<Map<string, number | null>> {
  const contagem = new Map<string, Map<number, number>>(ids.map((id) => [id, new Map()]));
  const pedidos = new Set(ids);
  for (let i = 0; i < ids.length; i += 5) {
    const lote = ids.slice(i, i + 5).map(Number);
    try {
      const r = await buscarJson<{ matchHistoryStats?: Partida[] }>(
        `${base}/getRecentMatchHistory?title=${title}&profile_ids=${encodeURIComponent(JSON.stringify(lote))}`,
      );
      for (const p of r.matchHistoryStats ?? []) {
        const membros = p.matchhistorymember ?? [];
        if (membros.length !== 2) continue; // só 1v1
        // matchhistorymember tem prioridade: o outro às vezes traz 0 no lugar do número real.
        const civ = new Map<number, number>();
        for (const m of [...(p.matchhistoryreportresults ?? []), ...membros]) {
          const n = typeof m.civilization_id === "number" ? m.civilization_id : null;
          if (n !== null && n >= 0) civ.set(m.profile_id, n);
        }
        for (const [perfil, n] of civ) {
          const id = String(perfil);
          if (!pedidos.has(id)) continue;
          const c = contagem.get(id)!;
          c.set(n, (c.get(n) ?? 0) + 1);
        }
      }
    } catch (erro) {
      console.warn(`  histórico de ${lote.join(",")} não veio: ${(erro as Error).message}`);
      for (const id of lote) contagem.delete(String(id));
    }
  }
  const resultado = new Map<string, number | null>();
  for (const [id, c] of contagem) {
    const top = [...c.entries()].sort((a, b) => b[1] - a[1])[0];
    resultado.set(id, top ? top[0] : null);
  }
  return resultado;
}

/** URL da foto Steam de cada conta pedida (null quando não há foto ou a conta não é Steam). */
async function fotosSteam(raiz: string, title: string, contas: { id: string; nome: string }[]): Promise<Map<string, string | null>> {
  const resultado = new Map<string, string | null>();
  for (const c of contas) if (!c.nome.startsWith("/steam/")) resultado.set(c.id, null);
  const steam = contas.filter((c) => c.nome.startsWith("/steam/"));
  for (let i = 0; i < steam.length; i += 10) {
    const lote = steam.slice(i, i + 10);
    const qs = new URLSearchParams({
      title,
      request: "/ISteamUser/GetPlayerSummaries/v0002/",
      profileNames: JSON.stringify(lote.map((c) => c.nome)),
    });
    try {
      const r = await buscarJson<{ steamResults?: { response?: { players?: { steamid: string; avatarmedium?: string; avatarfull?: string; avatarhash?: string }[] } } }>(
        `${raiz}/community/external/proxysteamuserrequest?${qs}`,
      );
      const jogadores = r.steamResults?.response?.players;
      if (!Array.isArray(jogadores)) throw new Error("resposta sem steamResults.response.players");
      for (const c of lote) {
        const p = jogadores.find((j) => j.steamid === c.nome.slice("/steam/".length));
        // A grande (184 px): a média (64 px) fica borrada na carta.
        const url = p?.avatarfull || p?.avatarmedium || null;
        resultado.set(c.id, url && p?.avatarhash !== AVATAR_PADRAO_STEAM && !url.includes(AVATAR_PADRAO_STEAM) ? url : null);
      }
    } catch (erro) {
      // 404 é definitivo (o proxy Steam da World's Edge responde 404 em todas as coletas desde
      // dezembro de 2026): não adianta tentar os outros lotes agora (auditoria da publicação, ciclo 10).
      const restantes = steam.length - i;
      console.warn(`  fotos Steam de ${erro instanceof ErroDefinitivo ? restantes : lote.length} contas não vieram: ${(erro as Error).message}`);
      if (erro instanceof ErroDefinitivo) break;
    }
  }
  return resultado;
}

const vencido = (em: string | undefined, limite: number) => !em || new Date(em).getTime() < limite;

/**
 * Preenche `avatar` e `faccao` das entradas (já ordenadas por ELO) com o cache e renova
 * algumas contas por coleta. `nomes` liga o profile_id ao identificador da plataforma ("/steam/...").
 */
export async function completarPerfis(opcoes: {
  jogo: string;
  /** Endereço da API de leaderboard (…/community/leaderboard). */
  base: string;
  title: string;
  entradas: EntradaColetada[];
  nomes: Map<string, string>;
}) {
  const { jogo, base, title, entradas, nomes } = opcoes;
  const raiz = base.replace(/\/community\/leaderboard\/?$/, "");
  const arquivo = join(PASTA_DADOS, "cache", `${jogo}-perfis.json`);
  const cache: Cache = existsSync(arquivo) ? JSON.parse(readFileSync(arquivo, "utf8")) : {};
  const limite = Date.now() - DIAS_VALIDADE * 86_400_000;
  const agora = new Date().toISOString();
  const ids = entradas.map((e) => e.idExterno);
  const porIdade = (campo: "avatarEm" | "faccaoEm") => (a: string, b: string) =>
    (cache[a]?.[campo] ?? "").localeCompare(cache[b]?.[campo] ?? "");

  // Fotos
  const semFoto = ids.filter((id) => vencido(cache[id]?.avatarEm, limite)).sort(porIdade("avatarEm")).slice(0, FOTOS_POR_COLETA);
  const fotos = await fotosSteam(raiz, title, semFoto.map((id) => ({ id, nome: nomes.get(id) ?? "" })));
  for (const [id, url] of fotos) cache[id] = { ...cache[id], avatar: url, avatarEm: agora };

  // Civilização ou deus
  const semCiv = ids.filter((id) => vencido(cache[id]?.faccaoEm, limite)).sort(porIdade("faccaoEm")).slice(0, CIVS_POR_COLETA);
  if (semCiv.length) {
    const tabela = await tabelaCivs(base, title);
    const civs = await civsMaisUsadas(base, title, semCiv);
    const desconhecidos = new Set<number>();
    for (const [id, n] of civs) {
      const nome = n === null ? null : (tabela.get(n) ?? null);
      if (n !== null && !nome) desconhecidos.add(n);
      cache[id] = { ...cache[id], civId: n, faccao: nome, faccaoEm: agora };
    }
    if (desconhecidos.size) console.warn(`  números de civilização sem nome: ${[...desconhecidos].join(", ")}`);
  }

  for (const e of entradas) {
    const c = cache[e.idExterno];
    if (!c) continue;
    e.avatar = c.avatar ?? null;
    e.faccao = c.faccao ?? null;
  }
  const comFoto = entradas.filter((e) => e.avatar).length;
  const comCiv = entradas.filter((e) => e.faccao).length;
  console.log(`  perfis: ${fotos.size} fotos e ${semCiv.length} civilizações consultadas; ${comFoto} contas com foto, ${comCiv} com civilização`);

  mkdirSync(join(PASTA_DADOS, "cache"), { recursive: true });
  writeFileSync(arquivo, JSON.stringify(cache, null, 2) + "\n");
}
