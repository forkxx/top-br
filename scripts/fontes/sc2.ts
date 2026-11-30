// StarCraft II: ladder da CBSC2 (Circuito Brasileiro de StarCraft II), www.cecesports.com/cbsc2/ladder.
// A página é um app Next.js que lê tudo de um JSON público, sem chave: GET /api/ladder.
// Conferido em 29/11/2026: sem robots.txt; os termos de uso permitem usar o conteúdo sem fins
// comerciais indevidos. A plataforma atualiza o MMR de hora em hora (campo updatedAt).
//
// Cada item é uma conta/raça de um usuário inscrito ("Join the Ranking", login pela Battle.net):
//   { id, race, mmr, league, userId, createdAt, updatedAt, user: { name } }
// Não vem id da Battle.net, vitórias/derrotas, posição mundial nem foto. Um mesmo usuário aparece
// uma vez por raça ou conta; aqui fica a entrada de maior MMR de cada usuário, dando preferência ao
// MMR desta temporada (pedido do Max): o MMR de temporadas anteriores só vale para quem não jogou
// a atual, e essa entrada sai com `temporadaAnterior: true`.
// Todos são da comunidade brasileira inscrita na CBSC2, então entram com país BR.
//
// Posição mundial ESTIMADA: o MMR da CBSC2 é o mesmo MMR da Battle.net que o SC2Pulse lê, então a
// posição mundial de cada conta é a posição desse MMR no ladder 1v1 mundial do SC2Pulse (ver
// posicoesMundiaisPorMmr). Só para contas com MMR desta temporada: a CBSC2 deixa na ladder o
// último MMR de quem não jogou a temporada atual (updatedAt anterior ao início dela), e esse
// MMR antigo não tem posição no ladder de agora. Testado em 30/11/2026: das 80 contas da
// temporada, 41 casaram exatamente (nick, raça e MMR) com um time do SC2Pulse, e a posição
// calculada bateu com o globalRank dele (diferença de até 10 posições, por empates e pelo
// intervalo entre as atualizações).

import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";
import { buscarJson, validar } from "../lib/http.ts";
import type { Fonte } from "./tipos.ts";
import { infoTemporada, posicoesMundiaisPorMmr, topoMundialSc2Pulse } from "./sc2pulse.ts";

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

    // Início da temporada atual (SC2Pulse): separa o MMR desta temporada do MMR que a CBSC2 guarda
    // de temporadas anteriores. Se o SC2Pulse falhar, fica a regra antiga (maior MMR de cada usuário).
    let info: { temporada: number; inicio: string } | null = null;
    try {
      info = await infoTemporada();
    } catch (erro) {
      console.warn(`  temporada atual (SC2Pulse) não veio: ${(erro as Error).message}`);
    }
    const daTemporada = (i: ItemLadder) => !info || (i.updatedAt ?? "") >= info.inicio;

    // Uma entrada por usuário: a de maior MMR desta temporada; sem nenhuma desta temporada, a de
    // maior MMR das anteriores (marcada com temporadaAnterior).
    const melhor = new Map<string, ItemLadder>();
    for (const i of itens) {
      const antes = melhor.get(i.userId);
      const melhorQue = !antes || (daTemporada(i) && !daTemporada(antes)) || (daTemporada(i) === daTemporada(antes) && antes.mmr < i.mmr);
      if (melhorQue) melhor.set(i.userId, i);
    }

    // Posição mundial estimada pelo SC2Pulse, só para MMR desta temporada. Se falhar, a coleta BR segue sem ela.
    let posicoes = new Map<number, number>();
    if (info) {
      try {
        const mmrs = [...melhor.values()].filter(daTemporada).map((i) => i.mmr);
        posicoes = await posicoesMundiaisPorMmr(info.temporada, mmrs);
        console.log(`  posição mundial estimada (SC2Pulse): ${posicoes.size} MMRs de ${mmrs.length} contas da temporada`);
      } catch (erro) {
        console.warn(`  posição mundial estimada (SC2Pulse) não veio: ${(erro as Error).message}`);
      }
    }
    const posicaoDe = (i: ItemLadder) => (info && daTemporada(i) ? (posicoes.get(i.mmr) ?? null) : null);

    const entradas: (EntradaColetada & { liga: string | null })[] = [...melhor.values()]
      .sort((a, b) => b.mmr - a.mmr)
      .map((i) => ({
        idExterno: `${PREFIXO_CBSC2}${i.userId}`,
        nick: (i.user?.name ?? "").trim() || "Sem nome",
        elo: i.mmr,
        posicaoMundial: posicaoDe(i),
        vitorias: 0,
        derrotas: 0,
        pais: "br",
        faccao: RACAS[(i.race ?? "").toLowerCase()] ?? null,
        avatar: null,
        liga: LIGAS[(i.league ?? "").toLowerCase()] ?? null,
        ...(daTemporada(i) ? {} : { temporadaAnterior: true }),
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
