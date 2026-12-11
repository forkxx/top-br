// Warcraft III Reforged: ladder 1v1 do W3Champions (website-backend.w3champions.com).
// O endpoint não é documentado oficialmente. Cada liga devolve um pedaço do ladder, então a
// coleta percorre as ligas da temporada atual nos gateways Europa (20) e América (10),
// filtra quem tem país BR e calcula a posição mundial pelo MMR entre todas as contas lidas.

import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";
import { buscarJson, validar } from "../lib/http.ts";
import { TAMANHO_TOPO_MUNDIAL, type Fonte } from "./tipos.ts";

const BASE = "https://website-backend.w3champions.com/api";
const GATEWAYS = [20, 10];
const MODO_1V1 = 1;
// Quem joga com várias raças tem um MMR por raça. Vale o maior MMR entre as raças com pelo
// menos esse número de partidas na temporada (5, a MD5 padrão da W3Champions); raça com menos
// jogos só conta se nenhuma outra chegar ao mínimo.
const MINIMO_PARTIDAS = 5;

/** A entrada da raça principal, com as outras raças firmes (que também passam do mínimo) em `outrasRacas`. */
function racaPrincipal(racas: EntradaColetada[]): EntradaColetada {
  const firmes = racas.filter((e) => e.vitorias + e.derrotas >= MINIMO_PARTIDAS);
  const principal = (firmes.length ? firmes : racas).reduce((a, b) => (b.elo > a.elo ? b : a));
  const outras = firmes
    .filter((e) => e !== principal && e.faccao && e.faccao !== principal.faccao)
    .sort((a, b) => b.elo - a.elo)
    .map((e) => ({ faccao: e.faccao!, elo: e.elo, vitorias: e.vitorias, derrotas: e.derrotas, ...(typeof e.nivel === "number" ? { nivel: e.nivel } : {}) }));
  return outras.length ? { ...principal, outrasRacas: outras } : principal;
}

const RACAS: Record<number, string> = { 0: "Aleatório", 1: "Humano", 2: "Orc", 4: "Elfo Noturno", 8: "Morto-vivo" };

// Retrato escolhido pelo jogador no W3Champions. O ladder já traz a categoria e o número do
// retrato em `playersInfo`; a URL segue a regra do site deles (código aberto em
// github.com/w3champions/website, src/helpers/url-functions.ts). O site usa a imagem direto
// do servidor deles, com as iniciais como reserva se ela não carregar.
const RETRATOS = "https://storage.w3champions.com/prod/integration/icons/";
const CATEGORIAS: Record<number, string> = { 0: "RANDOM", 1: "HUMAN", 2: "ORC", 4: "NIGHTELF", 8: "UNDEAD", 64: "STARTER" };
const ESPECIAL = 32;

function urlRetrato(info: { selectedRace?: number | null; pictureId?: number | null; isClassicPicture?: boolean }) {
  const { selectedRace: cat, pictureId: id } = info;
  if (typeof cat !== "number" || typeof id !== "number" || id <= 0) return null;
  if (cat === ESPECIAL) return `${RETRATOS}specialAvatars/SPECIAL_${id}.jpg?v=2`;
  // Categoria 16 ("total") não tem retrato próprio: o W3Champions mostra o ícone da raça.
  const nome = CATEGORIAS[cat];
  if (!nome) return null;
  return `${RETRATOS}raceAvatars/${info.isClassicPicture ? "classic/" : ""}${nome}_${id}.jpg?v=2`;
}

interface ItemLadder {
  race?: number;
  /** Pontos de ranking: o site da W3Champions mostra a parte inteira como nível e a fracionária como a barra. */
  rankingPoints?: number;
  player?: { mmr: number; wins: number; losses: number; name?: string };
  playersInfo?: {
    battleTag: string;
    countryCode?: string | null;
    location?: string | null;
    selectedRace?: number | null;
    pictureId?: number | null;
    isClassicPicture?: boolean;
  }[];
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
    const porConta = new Map<string, EntradaColetada[]>();
    // As ligas são lidas 3 por vez (com a mesma pausa de 0,7 s depois de cada chamada): em fila eram
    // ~118 chamadas em ~97 s, o jogo mais lento da coleta (auditoria da publicação, ciclo 08).
    // A ordem das contas não depende da ordem de chegada: tudo é reordenado por MMR no fim.
    const SIMULTANEAS = 3;
    const lerLiga = (gateway: number, liga: number) =>
      buscarJson<ItemLadder[]>(`${BASE}/ladder/${liga}?gateWay=${gateway}&gameMode=${MODO_1V1}&season=${temporada}`, { pausaMs: 700 });
    const juntarItens = (itens: ItemLadder[]) => {
      for (const item of itens) {
        const info = item.playersInfo?.[0];
        if (!info?.battleTag || !item.player || typeof item.player.mmr !== "number") continue;
        const chave = info.battleTag.toLowerCase();
        // Quem joga com mais de uma raça aparece uma vez por raça; a escolha fica para o fim.
        if (!porConta.has(chave)) porConta.set(chave, []);
        porConta.get(chave)!.push({
          idExterno: info.battleTag,
          nick: info.battleTag.split("#")[0],
          elo: item.player.mmr,
          posicaoMundial: null,
          vitorias: item.player.wins ?? 0,
          derrotas: item.player.losses ?? 0,
          pais: paisDe(info),
          faccao: RACAS[item.race ?? -1] ?? null,
          avatar: urlRetrato(info),
          ...(typeof item.rankingPoints === "number" && Number.isFinite(item.rankingPoints) ? { nivel: Math.round(item.rankingPoints * 1000) / 1000 } : {}),
        });
      }
    };
    for (const [gateway, ids] of await ligas(temporada)) {
      let vaziasSeguidas = 0;
      let parar = false;
      for (let i = 0; i < ids.length && !parar; i += SIMULTANEAS) {
        const lote = ids.slice(i, i + SIMULTANEAS);
        const respostas = await Promise.all(lote.map((liga) => lerLiga(gateway, liga)));
        // Processa na ordem das ligas, com a mesma regra de parada de antes (3 ligas vazias seguidas depois da 5).
        for (let k = 0; k < lote.length; k++) {
          const itens = respostas[k];
          validar(Array.isArray(itens), `ladder ${lote[k]} não é uma lista`);
          vaziasSeguidas = itens.length === 0 ? vaziasSeguidas + 1 : 0;
          if (vaziasSeguidas >= 3 && lote[k] > 5) {
            parar = true;
            break;
          }
          juntarItens(itens);
        }
      }
    }
    validar(porConta.size > 0, "nenhuma conta no ladder");
    const todas = [...porConta.values()].map(racaPrincipal).sort((a, b) => b.elo - a.elo);
    todas.forEach((e, i) => (e.posicaoMundial = i + 1));
    const curadasMin = new Set(curadas.map((c) => c.toLowerCase()));
    const entradas = todas.filter((e) => e.pais === "br" || curadasMin.has(e.idExterno.toLowerCase()));
    console.log(`  ${entradas.filter((e) => e.avatar).length} de ${entradas.length} contas com retrato`);
    // Top pelo nível (a ordem da página de rankings da W3Champions): uma linha por conta, com a raça de
    // maior nível. A página deles lista conta e raça separadas; aqui a mesma pessoa não aparece duas vezes.
    const porNivel = [...porConta.values()]
      .map((racas) => racas.filter((e) => typeof e.nivel === "number"))
      .filter((racas) => racas.length)
      .map((racas) => racas.reduce((a, b) => (b.nivel! > a.nivel! || (b.nivel === a.nivel && b.elo > a.elo) ? b : a)))
      .sort((a, b) => b.nivel! - a.nivel! || b.elo - a.elo)
      .slice(0, TAMANHO_TOPO_MUNDIAL)
      .map((e, i) => ({ ...e, posicaoMundial: i + 1 }));
    console.log(`  top por nível: ${porNivel.length} contas${porNivel.length ? "" : " (o ladder não trouxe rankingPoints)"}`);
    // Top mundial: as primeiras contas pelo MMR, de qualquer país (o país vem do perfil no W3Champions).
    return { temporada: String(temporada), entradas, topoMundial: { entradas: todas.slice(0, TAMANHO_TOPO_MUNDIAL), porNivel } };
  },
};
