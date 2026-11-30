// Fonte antiga do SC2 (até 29/11/2026), trocada pela ladder da CBSC2 (sc2.ts). Fica aqui como
// alternativa: para voltar, registre `sc2pulse` no lugar de `sc2` em scripts/coletar.ts.
// StarCraft II: ladder 1v1 do SC2Pulse (sc2pulse.nephest.com), API pública sem chave.
// O SC2Pulse lê o ladder oficial da Blizzard e liga as contas a jogadores profissionais
// (Liquipedia/Aligulac). A Battle.net não informa país das contas comuns, então quem tem
// país é só o jogador profissional cadastrado: a coleta percorre as ligas Diamante, Mestre e
// Grão-Mestre das regiões Américas, Europa e Coreia, junta os profissionais que aparecem e
// pergunta o país deles em lote. Contas da lista curada (id do personagem no SC2Pulse) entram
// mesmo sem cadastro de profissional.
// Limite informado pela API nos cabeçalhos: 4 chamadas por segundo (rajada de 12).
// Não há retrato nessa API: o site mostra o ícone de interrogação.

import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";
import { buscarJson, validar } from "../lib/http.ts";
import { TAMANHO_TOPO_MUNDIAL, type Fonte } from "./tipos.ts";

const BASE = "https://sc2pulse.nephest.com/sc2/api";
const REGIOES = ["US", "EU", "KR"];
const LIGAS = ["GRANDMASTER", "MASTER", "DIAMOND"];
const PAUSA = 400;
const MAX_PAGINAS = 200;

const RACAS: Record<string, string> = { TERRAN: "Terran", ZERG: "Zerg", PROTOSS: "Protoss", RANDOM: "Aleatório" };
const NOMES_LIGA: Record<number, string> = {
  0: "Bronze", 1: "Prata", 2: "Ouro", 3: "Platina", 4: "Diamante", 5: "Mestre", 6: "Grão-Mestre",
};
const FILA_1V1 = 201;

interface Membro {
  character: { id: number; name: string; tag?: string; region: string };
  raceGames?: Record<string, number>;
  proNickname?: string | null;
  proPlayer?: { proPlayer?: { id: number; nickname?: string | null; country?: string | null } } | null;
}

interface Time {
  rating: number;
  wins: number;
  losses: number;
  region: string;
  season: number;
  globalRank?: number | null;
  league?: { type?: number; queueType?: number };
  leagueType?: number;
  members: Membro[];
}

interface Grupo {
  proPlayers: { proPlayer: { id: number; nickname: string; country: string | null } }[];
}

async function temporadaAtual(): Promise<number> {
  return (await infoTemporada()).temporada;
}

/** Temporada atual (número da Battle.net nas Américas) e o início mais tardio dela entre Américas, Europa e Coreia. */
export async function infoTemporada(): Promise<{ temporada: number; inicio: string }> {
  const lista = await buscarJson<{ battlenetId: number; region: string; start?: string }[]>(`${BASE}/season/list/all`, { pausaMs: PAUSA });
  validar(Array.isArray(lista) && lista.length > 0, "lista de temporadas vazia");
  const temporada = Math.max(...lista.filter((s) => s.region === "US").map((s) => s.battlenetId));
  const inicios = lista.filter((s) => s.battlenetId === temporada && REGIOES.includes(s.region) && s.start).map((s) => s.start!);
  validar(inicios.length > 0, "temporada atual sem data de início");
  return { temporada, inicio: inicios.sort().at(-1)! };
}

/** Raça com mais partidas na temporada. */
function racaDe(m: Membro): string | null {
  const jogos = Object.entries(m.raceGames ?? {}).sort((a, b) => b[1] - a[1]);
  return jogos.length ? (RACAS[jogos[0][0]] ?? null) : null;
}

function entradaDe(t: Time, idExterno: string, nick: string, pais: string | null): EntradaColetada & { liga: string | null } {
  const m = t.members[0];
  const liga = t.league?.type ?? t.leagueType;
  return {
    idExterno,
    idPerfil: String(m.character.id),
    nick,
    elo: t.rating,
    posicaoMundial: t.globalRank ?? null,
    vitorias: t.wins ?? 0,
    derrotas: t.losses ?? 0,
    pais,
    faccao: racaDe(m),
    avatar: null,
    liga: typeof liga === "number" ? (NOMES_LIGA[liga] ?? null) : null,
  };
}

const nickDoPersonagem = (m: Membro) => m.character.tag || m.character.name.split("#")[0];

export const sc2pulse: Fonte = {
  jogo: "sc2",
  nome: "SC2Pulse",
  modo: "1v1",
  async coletar(curadas) {
    const temporada = await temporadaAtual();

    // Melhor time 1v1 de cada profissional (quem tem mais de uma conta fica com a de maior MMR).
    const porPro = new Map<number, Time>();
    let lidos = 0;
    for (const regiao of REGIOES) {
      let depois: string | null = null;
      let paginas = 0;
      do {
        const ligas = LIGAS.map((l) => `&league=${l}`).join("");
        const url =
          `${BASE}/teams?season=${temporada}&queue=LOTV_1V1&teamType=ARRANGED&region=${regiao}${ligas}&sort=-rating` +
          (depois ? `&after=${encodeURIComponent(depois)}` : "");
        const pagina: { result: Time[]; navigation?: { after?: string | null } } = await buscarJson(url, { pausaMs: PAUSA });
        validar(Array.isArray(pagina?.result), `página do ladder ${regiao} sem lista`);
        for (const t of pagina.result) {
          const id = t.members?.[0]?.proPlayer?.proPlayer?.id;
          if (typeof id !== "number" || typeof t.rating !== "number") continue;
          const antes = porPro.get(id);
          if (!antes || antes.rating < t.rating) porPro.set(id, t);
        }
        lidos += pagina.result.length;
        depois = pagina.navigation?.after ?? null;
        paginas++;
      } while (depois && paginas < MAX_PAGINAS);
      console.log(`  ${regiao}: ${paginas} páginas`);
    }
    validar(lidos > 0, "nenhum time no ladder");

    // País dos profissionais, em lotes.
    const ids = [...porPro.keys()];
    const entradas: EntradaColetada[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const q = ids.slice(i, i + 50).map((id) => `proPlayerId=${id}`).join("&");
      const grupo = await buscarJson<Grupo>(`${BASE}/group?${q}`, { pausaMs: PAUSA });
      validar(Array.isArray(grupo?.proPlayers), "resposta de profissionais sem lista");
      for (const { proPlayer: p } of grupo.proPlayers) {
        const pais = p.country ? p.country.toLowerCase() : null;
        if (pais !== "br") continue;
        const t = porPro.get(p.id)!;
        entradas.push(entradaDe(t, `pro-${p.id}`, p.nickname || nickDoPersonagem(t.members[0]), pais));
      }
    }

    // Contas da lista curada: id do personagem no SC2Pulse, ou "pro-<id>" de um profissional já lido.
    const jaTem = new Set(entradas.map((e) => e.idExterno.toLowerCase()));
    for (const conta of curadas) {
      if (jaTem.has(conta.toLowerCase())) continue;
      const pro = /^pro-(\d+)$/i.exec(conta);
      if (pro) {
        const t = porPro.get(Number(pro[1]));
        if (t) entradas.push(entradaDe(t, conta, t.members[0].proNickname || nickDoPersonagem(t.members[0]), null));
        continue;
      }
      if (!/^\d+$/.test(conta)) {
        console.warn(`  conta curada ignorada (use o id numérico do personagem no SC2Pulse): ${conta}`);
        continue;
      }
      const times = await buscarJson<Time[]>(`${BASE}/character-teams?characterId=${conta}&season=${temporada}`, { pausaMs: PAUSA });
      const t = (times ?? [])
        .filter((x) => (x.league?.queueType ?? FILA_1V1) === FILA_1V1 && x.members?.length === 1)
        .sort((a, b) => b.rating - a.rating)[0];
      if (t) entradas.push(entradaDe(t, conta, nickDoPersonagem(t.members[0]), null));
    }

    console.log(`  ${ids.length} profissionais no ladder lido (${lidos} times)`);
    return { temporada: String(temporada), entradas };
  },
};

/**
 * Top mundial do SC2 para os cartões internacionais (a ladder da CBSC2 só tem brasileiros).
 * Lê a primeira página de Grão-Mestre 1v1 de cada região (Américas, Europa e Coreia), ordena
 * pelo MMR e deixa uma conta por jogador (a de maior MMR de cada profissional ou personagem).
 * O país vem do cadastro de profissionais do SC2Pulse; conta sem cadastro fica sem país.
 */
export async function topoMundialSc2Pulse(): Promise<{ temporada: string; entradas: EntradaColetada[] }> {
  const temporada = await temporadaAtual();
  const times: Time[] = [];
  for (const regiao of REGIOES) {
    const url = `${BASE}/teams?season=${temporada}&queue=LOTV_1V1&teamType=ARRANGED&region=${regiao}&league=GRANDMASTER&sort=-rating`;
    const pagina: { result: Time[] } = await buscarJson(url, { pausaMs: PAUSA });
    validar(Array.isArray(pagina?.result), `página do ladder ${regiao} sem lista`);
    times.push(...pagina.result.filter((t) => typeof t.rating === "number" && t.members?.length === 1));
  }
  validar(times.length > 0, "nenhum time de Grão-Mestre lido");
  times.sort((a, b) => b.rating - a.rating);
  const vistos = new Set<string>();
  const topo: Time[] = [];
  for (const t of times) {
    const m = t.members[0];
    const pro = m.proPlayer?.proPlayer?.id;
    const chave = typeof pro === "number" ? `pro-${pro}` : `c-${m.character.id}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    topo.push(t);
    if (topo.length >= TAMANHO_TOPO_MUNDIAL) break;
  }
  const ids = topo.map((t) => t.members[0].proPlayer?.proPlayer?.id).filter((id): id is number => typeof id === "number");
  const pros = new Map<number, { nickname?: string | null; country?: string | null }>();
  if (ids.length) {
    const grupo = await buscarJson<Grupo>(`${BASE}/group?${ids.map((id) => `proPlayerId=${id}`).join("&")}`, { pausaMs: PAUSA });
    for (const { proPlayer: p } of grupo?.proPlayers ?? []) pros.set(p.id, p);
  }
  const entradas = topo.map((t, i) => {
    const m = t.members[0];
    const proId = m.proPlayer?.proPlayer?.id;
    const p = typeof proId === "number" ? pros.get(proId) : undefined;
    const pais = (p?.country ?? m.proPlayer?.proPlayer?.country ?? null)?.toLowerCase() ?? null;
    const nick = p?.nickname || m.proNickname || m.proPlayer?.proPlayer?.nickname || nickDoPersonagem(m);
    const { liga: _liga, ...e } = entradaDe(t, typeof proId === "number" ? `pro-${proId}` : String(m.character.id), nick, pais);
    void _liga;
    return { ...e, posicaoMundial: i + 1 };
  });
  return { temporada: String(temporada), entradas };
}

/**
 * Posição mundial estimada de cada MMR no ladder 1v1 da temporada atual do SC2Pulse (Américas,
 * Europa, Coreia e China juntas). Pede a página do ladder mundial ordenado pelo MMR a partir do
 * maior MMR ainda sem posição (o cursor de paginação da própria API) e usa o `globalRank` do primeiro
 * time com MMR igual ou menor: é a posição que o SC2Pulse mostra para esse MMR. O SC2Pulse conta
 * times, ou seja, cada raça de cada conta; por jogador a posição seria um pouco melhor.
 * Todos os outros MMRs que caem na mesma página saem dela, sem chamada nova (até 30/11/2026 era
 * uma chamada por MMR: 59 na coleta das 08:19). Pausa de 0,25 s: o limite da API é 4 por segundo.
 */
export async function posicoesMundiaisPorMmr(temporada: number, mmrs: number[]): Promise<Map<number, number>> {
  const ligas = ["GRANDMASTER", "MASTER", "DIAMOND", "PLATINUM", "GOLD", "SILVER", "BRONZE"].map((l) => `&league=${l}`).join("");
  const regioes = [...REGIOES, "CN"].map((r) => `&region=${r}`).join("");
  const posicoes = new Map<number, number>();
  const pendentes = [...new Set(mmrs)].sort((a, b) => b - a);
  let chamadas = 0;
  while (pendentes.length) {
    const mmr = pendentes[0];
    // Cursor {rating: mmr + 1, id: 0}: a página começa no primeiro time com MMR <= mmr.
    const depois = Buffer.from(JSON.stringify({ id: 0, rating: mmr + 1 })).toString("base64");
    const url =
      `${BASE}/teams?season=${temporada}&queue=LOTV_1V1&teamType=ARRANGED${regioes}${ligas}&sort=-rating` +
      `&after=${encodeURIComponent(depois)}`;
    const pagina: { result: Time[] } = await buscarJson(url, { pausaMs: 250 });
    chamadas++;
    validar(Array.isArray(pagina?.result), "página do ladder mundial sem lista");
    const times = pagina.result.filter((t) => typeof t.rating === "number" && typeof t.globalRank === "number");
    const menor = times.length ? times[times.length - 1].rating : Infinity;
    // Resolve o MMR pedido e todos os seguintes que esta página cobre.
    while (pendentes.length) {
      const m = pendentes[0];
      if (m !== mmr && m < menor) break;
      pendentes.shift();
      const t = times.find((x) => x.rating <= m);
      if (t) posicoes.set(m, t.globalRank!);
    }
  }
  console.log(`  posição mundial: ${chamadas} chamadas para ${new Set(mmrs).size} MMRs`);
  return posicoes;
}
