// Partidas 1v1 das contas brasileiras, com o adversário e o ELO ganho ou perdido em cada uma.
// Grava dados/partidas/<jogo>.json (formato em src/lib/formato-partidas.ts), de onde saem o
// "Mais ganhou ELO contra" / "Mais perdeu ELO contra" do perfil e o cartão "Nêmesis".
// Uso: node --experimental-strip-types scripts/partidas.ts [wc3 aoe4 aoe2 aom]
//
// Roda depois da coleta dos rankings (.github/workflows/coleta.yml). Para não sobrecarregar as
// fontes, só consulta quem jogou desde a última consulta (vitórias + derrotas do ranking mudaram)
// e cada jogo tem um limite de chamadas por execução; quem ficou de fora entra na próxima.
//
// O que cada fonte permite (conferido no código e na documentação das APIs em 14/12/2026):
// - WC3 (W3Champions, /api/matches/search): partida a partida com adversário, país e mmrGain, por
//   temporada, desde a primeira temporada. A busca para trás percorre as temporadas antigas aos poucos
//   e chega ao histórico inteiro. O MMR de quem ainda não está calibrado vem oculto: essas partidas
//   ficam de fora.
// - AoE4 (aoe4world, /api/v0/players/:id/games): partida a partida com rating_diff, país e adversário.
//   A busca para trás vai até 1 ano (as regras de uso do aoe4world pedem para não varrer o histórico
//   inteiro; para isso eles indicam os arquivos de dump).
// - AoE2 e AoM (World's Edge, getRecentMatchHistory): só as partidas mais recentes de cada conta,
//   com oldrating/newrating. Não há histórico antigo: o Top BR guarda a partir da primeira consulta.
// - SC2 (ladder da CBSC2): não informa partidas. Fica sem confrontos.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { EntradaColetada } from "../src/lib/tipos-coleta.ts";
import type { ArquivoPartidas, PartidaGuardada, PartidasDaConta } from "../src/lib/formato-partidas.ts";
import { PASTA_DADOS, lerLista, lerSnapshot, listarSnapshots } from "./lib/armazenamento.ts";
import { buscarJson, contextoColeta, novasMedidas } from "./lib/http.ts";
import { BASE_AOE } from "./fontes/worldsedge.ts";

type JogoPartidas = "wc3" | "aoe4" | "aoe2" | "aom";
const JOGOS: JogoPartidas[] = ["wc3", "aoe4", "aoe2", "aom"];
const FONTE: Record<JogoPartidas, string> = { wc3: "W3Champions", aoe4: "aoe4world", aoe2: "World's Edge", aom: "World's Edge" };

/** Chamadas por execução e por jogo (as consultas de quem jogou vêm primeiro; o resto vai para a busca para trás). */
const LIMITE: Record<JogoPartidas, number> = { wc3: 220, aoe4: 90, aoe2: 80, aom: 80 };
/** Tempo máximo por jogo, para não segurar a publicação. */
const TEMPO_MAXIMO_MS = 4 * 60_000;
/** Só para testes locais com respostas falsas (PARTIDAS_PAUSA=0). */
const ESCALA_PAUSA = Number(process.env.PARTIDAS_PAUSA ?? 1);
const DIA_S = 86_400;
const ANO_S = 365 * DIA_S;
/** WC3: mesmo sem mudança no V/D, a conta é consultada de novo depois disso (o V/D do ranking é só da raça principal e das firmes). */
const RECONSULTA_S = 2 * DIA_S;

const agoraS = () => Math.floor(Date.now() / 1000);
const iso = (s: number) => new Date(s * 1000).toISOString();

/* ------------------------------------------------------------------ */
/* Arquivo                                                             */
/* ------------------------------------------------------------------ */

const pasta = join(PASTA_DADOS, "partidas");
const arquivoDe = (jogo: JogoPartidas) => join(pasta, `${jogo}.json`);

function ler(jogo: JogoPartidas): ArquivoPartidas {
  const f = arquivoDe(jogo);
  if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8")) as ArquivoPartidas;
  return { jogo, fonte: FONTE[jogo], atualizadoEm: new Date().toISOString(), rivais: [], contas: {} };
}

/** Uma conta por linha e um adversário por linha: o diff no git mostra só quem jogou. */
function gravar(a: ArquivoPartidas) {
  mkdirSync(pasta, { recursive: true });
  const { rivais, contas, ...cab } = a;
  const linhasRivais = rivais.map((r) => JSON.stringify(r));
  const linhasContas = Object.keys(contas)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${JSON.stringify(contas[k])}`);
  const texto =
    JSON.stringify(cab).slice(0, -1) +
    `,"rivais":[\n${linhasRivais.join(",\n")}\n],"contas":{\n${linhasContas.join(",\n")}\n}}\n`;
  writeFileSync(arquivoDe(a.jogo as JogoPartidas), texto);
}

class Registro {
  private indice = new Map<string, number>();
  private a: ArquivoPartidas;
  constructor(a: ArquivoPartidas) {
    this.a = a;
    a.rivais.forEach(([id], i) => this.indice.set(id, i));
  }
  rival(id: string, nick: string, pais: string | null): number {
    const i = this.indice.get(id);
    const p = pais ? pais.toLowerCase() : null;
    if (i !== undefined) {
      // Nick e país mais recentes.
      this.a.rivais[i] = [id, nick || this.a.rivais[i][1], p ?? this.a.rivais[i][2]];
      return i;
    }
    this.a.rivais.push([id, nick || id, p]);
    this.indice.set(id, this.a.rivais.length - 1);
    return this.a.rivais.length - 1;
  }
}

/** Junta partidas novas às guardadas, sem repetir (mesmo início e mesmo adversário). */
function juntar(conta: PartidasDaConta, novas: PartidaGuardada[]) {
  const vistas = new Set(conta.p.map(([t, r]) => `${t}|${r}`));
  for (const n of novas) {
    const k = `${n[0]}|${n[1]}`;
    if (vistas.has(k)) continue;
    vistas.add(k);
    conta.p.push(n);
  }
  conta.p.sort((a, b) => a[0] - b[0]);
}

/* ------------------------------------------------------------------ */
/* Contas brasileiras do último snapshot                               */
/* ------------------------------------------------------------------ */

interface Alvo {
  id: string;
  vd: number;
  elo: number;
}

function alvos(jogo: JogoPartidas): Alvo[] {
  const arquivos = listarSnapshots(jogo);
  if (!arquivos.length) return [];
  const s = lerSnapshot(jogo, arquivos.at(-1)!);
  const lista = lerLista();
  const curadas = new Set(lista.jogadores.flatMap((j) => j.contas.filter((c) => c.jogo === jogo).map((c) => c.idExterno)));
  const excluidas = new Set(lista.excluir.filter((c) => c.jogo === jogo).map((c) => c.idExterno));
  const vd = (e: EntradaColetada) => e.vitorias + e.derrotas + (e.outrasRacas ?? []).reduce((n, r) => n + r.vitorias + r.derrotas, 0);
  return s.entradas
    .filter((e) => (e.pais === "br" || curadas.has(e.idExterno)) && !excluidas.has(e.idExterno))
    .map((e) => ({ id: e.idExterno, vd: vd(e), elo: e.elo }))
    .sort((a, b) => b.elo - a.elo);
}

/** Contas que jogaram desde a última consulta (ou nunca consultadas), as de maior ELO primeiro. */
function quemJogou(a: ArquivoPartidas, lista: Alvo[]): Alvo[] {
  const limite = a.jogo === "wc3" ? agoraS() - RECONSULTA_S : 0;
  const novas = lista.filter((x) => !a.contas[x.id]);
  const mudaram = lista.filter((x) => {
    const c = a.contas[x.id];
    return c && (c.vd !== x.vd || Date.parse(c.checadoEm) / 1000 < limite);
  });
  // Quem já está guardado e jogou vem antes das contas novas (que podem ser centenas na primeira vez).
  return [...mudaram, ...novas];
}

function contaVazia(vd: number): PartidasDaConta {
  return { vd, checadoEm: new Date().toISOString(), desde: null, p: [] };
}

/* ------------------------------------------------------------------ */
/* Orçamento                                                           */
/* ------------------------------------------------------------------ */

class Orcamento {
  usadas = 0;
  private inicio = Date.now();
  private limite: number;
  constructor(limite: number) {
    this.limite = limite;
  }
  get acabou() {
    return this.usadas >= this.limite || Date.now() - this.inicio > TEMPO_MAXIMO_MS;
  }
  async json<T>(url: string, pausaMs = 800): Promise<T> {
    this.usadas++;
    return buscarJson<T>(url, { pausaMs: pausaMs * ESCALA_PAUSA, tentativas: 2 });
  }
}

/* ------------------------------------------------------------------ */
/* WC3: W3Champions                                                    */
/* ------------------------------------------------------------------ */

const W3C = "https://website-backend.w3champions.com/api";

interface JogadorW3c {
  battleTag?: string;
  name?: string;
  oldMmr?: number | null;
  currentMmr?: number | null;
  mmrGain?: number | null;
  won?: boolean;
  countryCode?: string | null;
  location?: string | null;
}
interface PartidaW3c {
  startTime?: string | number;
  gameMode?: number;
  teams?: { players?: JogadorW3c[] }[];
}

/** Uma página de partidas 1v1 da conta numa temporada (as mais recentes primeiro). */
async function paginaW3c(o: Orcamento, reg: Registro, tag: string, temporada: number, offset: number) {
  const url = `${W3C}/matches/search?playerId=${encodeURIComponent(tag)}&gateway=20&season=${temporada}&gameMode=1&offset=${offset}&pageSize=100`;
  const r = await o.json<{ matches?: PartidaW3c[]; count?: number }>(url, 700);
  const partidas: PartidaGuardada[] = [];
  let maisAntiga: number | null = null;
  for (const m of r.matches ?? []) {
    const ms = typeof m.startTime === "number" ? (m.startTime < 1e12 ? m.startTime * 1000 : m.startTime) : Date.parse(m.startTime ?? "");
    const t = Math.floor(ms / 1000);
    if (!Number.isFinite(t)) continue;
    maisAntiga = maisAntiga === null ? t : Math.min(maisAntiga, t);
    const times = m.teams ?? [];
    if (times.length !== 2 || times.some((x) => (x.players ?? []).length !== 1)) continue;
    const jogadores = times.map((x) => x.players![0]);
    const eu = jogadores.find((p) => p.battleTag?.toLowerCase() === tag.toLowerCase());
    const ele = jogadores.find((p) => p !== eu);
    if (!eu || !ele?.battleTag) continue;
    const delta =
      typeof eu.mmrGain === "number"
        ? eu.mmrGain
        : typeof eu.currentMmr === "number" && eu.currentMmr > 0 && typeof eu.oldMmr === "number"
          ? eu.currentMmr - eu.oldMmr
          : null;
    if (delta === null) continue; // MMR oculto (conta ainda não calibrada)
    const rival = reg.rival(ele.battleTag, ele.name ?? ele.battleTag.split("#")[0], ele.countryCode || ele.location || null);
    partidas.push([t, rival, delta, eu.won ? 1 : 0]);
  }
  const total = typeof r.count === "number" ? r.count : null;
  const recebidas = (r.matches ?? []).length;
  const fim = recebidas < 100 || (total !== null && offset + recebidas >= total);
  return { partidas, maisAntiga, fim };
}

async function temporadasW3c(o: Orcamento): Promise<number[]> {
  const t = await o.json<{ id: number }[]>(`${W3C}/ladder/seasons`, 700);
  return (Array.isArray(t) ? t.map((x) => x.id) : []).filter(Number.isFinite).sort((a, b) => b - a);
}

async function wc3(a: ArquivoPartidas, lista: Alvo[], o: Orcamento) {
  const reg = new Registro(a);
  const temporadas = await temporadasW3c(o);
  if (!temporadas.length) throw new Error("lista de temporadas vazia");
  const atual = temporadas[0];
  const primeira = temporadas.at(-1)!;

  // 1) Quem jogou: partidas novas da temporada atual, até encontrar as já guardadas.
  for (const x of quemJogou(a, lista)) {
    if (o.acabou) break;
    const conta = (a.contas[x.id] ??= contaVazia(x.vd));
    const ultima = conta.p.at(-1)?.[0] ?? 0;
    const novas: PartidaGuardada[] = [];
    let offset = 0;
    let completo = false;
    for (;;) {
      const pg = await paginaW3c(o, reg, x.id, atual, offset);
      novas.push(...pg.partidas);
      if (pg.fim) completo = true;
      if (pg.fim || (pg.maisAntiga !== null && pg.maisAntiga <= ultima) || o.acabou) break;
      offset += 100;
    }
    juntar(conta, novas);
    conta.vd = x.vd;
    conta.checadoEm = new Date().toISOString();
    // Primeira leitura: a temporada atual inteira (ou até onde o orçamento deixou) já está guardada.
    // Se o orçamento cortou a leitura, a busca para trás começa pela própria temporada atual.
    if (!conta.fundo && !conta.completo) {
      conta.fundo = { temporada: completo ? atual - 1 : atual };
      if (completo) conta.desde = conta.p[0] ? iso(conta.p[0][0]) : null;
    }
  }

  // 2) Busca para trás: uma temporada inteira por vez, primeiro de quem está menos avançado
  //    (todas as contas chegam a 1 ano antes de alguém ir mais longe) e, no empate, de maior ELO.
  const naFila = lista
    .filter((x) => a.contas[x.id]?.fundo && !a.contas[x.id].completo)
    .sort((x, y) => (a.contas[y.id].fundo!.temporada ?? 0) - (a.contas[x.id].fundo!.temporada ?? 0) || y.elo - x.elo);
  for (const x of naFila) {
    if (o.acabou) break;
    const conta = a.contas[x.id];
    const temporada = conta.fundo!.temporada!;
    if (temporada < primeira) {
      conta.completo = true;
      delete conta.fundo;
      continue;
    }
    const novas: PartidaGuardada[] = [];
    let offset = 0;
    let terminou = false;
    let inicioTemporada: number | null = null;
    while (!o.acabou) {
      const pg = await paginaW3c(o, reg, x.id, temporada, offset);
      novas.push(...pg.partidas);
      if (pg.maisAntiga !== null) inicioTemporada = Math.min(inicioTemporada ?? pg.maisAntiga, pg.maisAntiga);
      if (pg.fim) {
        terminou = true;
        break;
      }
      offset += 100;
    }
    // Temporada lida pela metade: descarta e repete na próxima execução, para não deixar buraco.
    if (!terminou) break;
    juntar(conta, novas);
    conta.fundo = { temporada: temporada - 1 };
    // Sem partidas na temporada, o histórico completo vale pelo menos desde a partida mais antiga guardada.
    const desde = Math.min(inicioTemporada ?? Infinity, conta.p[0]?.[0] ?? Infinity, conta.desde ? Date.parse(conta.desde) / 1000 : Infinity);
    if (Number.isFinite(desde)) conta.desde = iso(desde);
    if (temporada - 1 < primeira) {
      conta.completo = true;
      delete conta.fundo;
    }
  }
}

/* ------------------------------------------------------------------ */
/* AoE4: aoe4world                                                     */
/* ------------------------------------------------------------------ */

const AOE4 = "https://aoe4world.com/api/v0";

interface JogadorAoe4 {
  profile_id?: number;
  name?: string;
  country?: string | null;
  result?: string | null;
  rating_diff?: number | null;
}
interface PartidaAoe4 {
  started_at?: string;
  teams?: { player?: JogadorAoe4 }[][];
}

async function paginaAoe4(o: Orcamento, reg: Registro, id: string, pagina: number, since?: number) {
  const qs = new URLSearchParams({ leaderboard: "rm_solo", limit: "50", page: String(pagina) });
  if (since !== undefined) qs.set("since", iso(since));
  const r = await o.json<{ games?: PartidaAoe4[] }>(`${AOE4}/players/${id}/games?${qs}`, 1000);
  const partidas: PartidaGuardada[] = [];
  let maisAntiga: number | null = null;
  for (const g of r.games ?? []) {
    const t = Math.floor(Date.parse(g.started_at ?? "") / 1000);
    if (!Number.isFinite(t)) continue;
    maisAntiga = maisAntiga === null ? t : Math.min(maisAntiga, t);
    const times = g.teams ?? [];
    if (times.length !== 2 || times.some((x) => x.length !== 1)) continue;
    const jogadores = times.map((x) => x[0]?.player);
    const eu = jogadores.find((p) => String(p?.profile_id) === id);
    const ele = jogadores.find((p) => p !== eu);
    if (!eu || !ele?.profile_id || typeof eu.rating_diff !== "number") continue;
    if (eu.result !== "win" && eu.result !== "loss") continue;
    const rival = reg.rival(String(ele.profile_id), ele.name ?? String(ele.profile_id), ele.country ?? null);
    partidas.push([t, rival, eu.rating_diff, eu.result === "win" ? 1 : 0]);
  }
  return { partidas, maisAntiga, fim: (r.games ?? []).length < 50 };
}

async function aoe4(a: ArquivoPartidas, lista: Alvo[], o: Orcamento) {
  const reg = new Registro(a);
  // 1) Quem jogou: partidas desde a última guardada. Conta nova começa pela busca para trás.
  for (const x of quemJogou(a, lista)) {
    if (o.acabou) break;
    const conta = a.contas[x.id];
    if (!conta) {
      a.contas[x.id] = { ...contaVazia(x.vd), fundo: { pagina: 1 }, checadoEm: new Date(0).toISOString() };
      continue;
    }
    if (conta.fundo?.pagina === 1) continue; // ainda não começou: a busca para trás pega as recentes
    const ultima = conta.p.at(-1)?.[0] ?? Date.parse(conta.checadoEm) / 1000;
    const novas: PartidaGuardada[] = [];
    for (let pagina = 1; !o.acabou; pagina++) {
      const pg = await paginaAoe4(o, reg, x.id, pagina, ultima + 1);
      novas.push(...pg.partidas);
      if (pg.fim) break;
    }
    juntar(conta, novas);
    conta.vd = x.vd;
    conta.checadoEm = new Date().toISOString();
  }

  // 2) Busca para trás, página a página (50 partidas), até 1 ano antes.
  const limite = agoraS() - ANO_S;
  const ordem = new Map(lista.map((x, i) => [x.id, i]));
  const naFila = Object.keys(a.contas)
    .filter((id) => a.contas[id].fundo && !a.contas[id].completo && ordem.has(id))
    .sort((x, y) => (a.contas[x].fundo!.pagina ?? 1) - (a.contas[y].fundo!.pagina ?? 1) || ordem.get(x)! - ordem.get(y)!);
  for (const id of naFila) {
    if (o.acabou) break;
    const conta = a.contas[id];
    const pagina = conta.fundo!.pagina ?? 1;
    const pg = await paginaAoe4(o, reg, id, pagina);
    juntar(conta, pg.partidas);
    if (pagina === 1) {
      conta.vd = lista[ordem.get(id)!].vd;
      conta.checadoEm = new Date().toISOString();
    }
    if (pg.fim || (pg.maisAntiga !== null && pg.maisAntiga < limite)) {
      conta.completo = true;
      delete conta.fundo;
      // Chegou ao começo do histórico: vale desde a primeira partida. Parou em 1 ano: desde o limite.
      const desde = pg.fim ? (conta.p[0]?.[0] ?? limite) : limite;
      conta.desde = iso(desde);
    } else {
      conta.fundo = { pagina: pagina + 1 };
      if (pg.maisAntiga !== null) conta.desde = iso(pg.maisAntiga);
    }
  }
}

/* ------------------------------------------------------------------ */
/* AoE2 e AoM: World's Edge                                            */
/* ------------------------------------------------------------------ */

interface MembroWe {
  profile_id: number;
  oldrating?: number;
  newrating?: number;
  outcome?: number;
  wins?: number;
  losses?: number;
  teamid?: number;
}
interface PartidaWe {
  id?: number;
  matchtype_id?: number;
  startgametime?: number;
  completiontime?: number;
  matchhistorymember?: MembroWe[];
}
interface PerfilWe {
  profile_id: number;
  alias?: string;
  country?: string | null;
}

const BASE_WE: Record<"aoe2" | "aom", { base: string; title: string }> = {
  aoe2: { base: BASE_AOE, title: "age2" },
  aom: { base: "https://athens-live-api.worldsedgelink.com/community/leaderboard", title: "athens" },
};

async function worldsEdge(jogo: "aoe2" | "aom", a: ArquivoPartidas, lista: Alvo[], o: Orcamento) {
  const { base, title } = BASE_WE[jogo];
  const reg = new Registro(a);
  const vdPorId = new Map(lista.map((x) => [x.id, x.vd]));
  const eloPorId = new Map(lista.map((x) => [x.id, x.elo]));
  const fila = quemJogou(a, lista);
  type Candidata = { conta: string; tipo: number; t: number; eu: MembroWe; ele: MembroWe };
  const candidatas: Candidata[] = [];
  const perfis = new Map<number, PerfilWe>();
  const consultadas: string[] = [];
  // Votos para o tipo de partida do 1v1 ranqueado: a partida mais recente de cada conta e tipo cujo
  // V/D do ladder (wins + losses do membro) ou ELO depois da partida (newrating) bate com o da conta
  // no ranking 1v1 que acabou de ser coletado. A API não documenta a tabela de tipos.
  const votos = new Map<number, number>();
  for (let i = 0; i < fila.length && !o.acabou; i += 5) {
    const lote = fila.slice(i, i + 5);
    const ids = lote.map((x) => Number(x.id)).filter(Number.isFinite);
    let r: { matchHistoryStats?: PartidaWe[]; profiles?: PerfilWe[] };
    try {
      r = await o.json(`${base}/getRecentMatchHistory?title=${title}&profile_ids=${encodeURIComponent(JSON.stringify(ids))}`, 1000);
    } catch (erro) {
      console.warn(`  partidas de ${ids.join(",")} não vieram: ${(erro as Error).message}`);
      continue;
    }
    for (const p of r.profiles ?? []) perfis.set(p.profile_id, p);
    const pedidos = new Set(lote.map((x) => x.id));
    const maisRecente = new Map<string, Candidata>();
    for (const m of r.matchHistoryStats ?? []) {
      const membros = m.matchhistorymember ?? [];
      if (membros.length !== 2 || typeof m.matchtype_id !== "number") continue;
      const t = m.startgametime ?? m.completiontime;
      if (typeof t !== "number") continue;
      for (const eu of membros) {
        const id = String(eu.profile_id);
        if (!pedidos.has(id)) continue;
        const ele = membros.find((x) => x !== eu)!;
        const c = { conta: id, tipo: m.matchtype_id, t, eu, ele };
        candidatas.push(c);
        {
          const antes = maisRecente.get(`${id}|${m.matchtype_id}`);
          if (!antes || antes.t < t) maisRecente.set(`${id}|${m.matchtype_id}`, c);
        }
      }
    }
    for (const c of maisRecente.values()) {
      const vd = vdPorId.get(c.conta);
      const bateVd = vd !== undefined && typeof c.eu.wins === "number" && typeof c.eu.losses === "number" && Math.abs(c.eu.wins + c.eu.losses - vd) <= 2;
      const bateElo = c.eu.newrating !== undefined && c.eu.newrating === eloPorId.get(c.conta);
      if (bateVd || bateElo) votos.set(c.tipo, (votos.get(c.tipo) ?? 0) + 1);
    }
    consultadas.push(...lote.map((x) => x.id));
  }
  const votado = [...votos.entries()].sort((x, y) => y[1] - x[1])[0];
  if (votado && votado[1] >= 3) {
    if (a.tipoPartida !== undefined && a.tipoPartida !== votado[0]) console.warn(`  tipo do 1v1 ranqueado mudou: ${a.tipoPartida} → ${votado[0]}`);
    a.tipoPartida = votado[0];
  }
  console.log(`  votos do tipo de partida: ${JSON.stringify(Object.fromEntries(votos))} (usado: ${a.tipoPartida ?? "nenhum ainda"})`);
  if (a.tipoPartida === undefined) {
    // Sem calibração, nada é gravado (e as contas são consultadas de novo na próxima execução).
    console.warn("  tipo do 1v1 ranqueado ainda não calibrado: partidas não gravadas");
    return;
  }
  const porConta = new Map<string, PartidaGuardada[]>();
  for (const c of candidatas) {
    if (c.tipo !== a.tipoPartida) continue;
    if (typeof c.eu.oldrating !== "number" || typeof c.eu.newrating !== "number" || c.eu.oldrating <= 0 || c.eu.newrating <= 0) continue;
    const perfil = perfis.get(c.ele.profile_id);
    const rival = reg.rival(String(c.ele.profile_id), perfil?.alias ?? String(c.ele.profile_id), perfil?.country ?? null);
    const lista = porConta.get(c.conta) ?? [];
    lista.push([c.t, rival, c.eu.newrating - c.eu.oldrating, c.eu.outcome === 1 ? 1 : 0]);
    porConta.set(c.conta, lista);
  }
  for (const id of consultadas) {
    const conta = (a.contas[id] ??= contaVazia(vdPorId.get(id) ?? 0));
    const novas = porConta.get(id) ?? [];
    juntar(conta, novas);
    conta.vd = vdPorId.get(id) ?? conta.vd;
    conta.checadoEm = new Date().toISOString();
    // A fonte só mostra as partidas recentes: o histórico vale desde a mais antiga da primeira leitura.
    if (!conta.desde) conta.desde = conta.p[0] ? iso(conta.p[0][0]) : new Date().toISOString();
  }
}

/* ------------------------------------------------------------------ */

async function coletar(jogo: JogoPartidas) {
  const a = ler(jogo);
  const lista = alvos(jogo);
  const o = new Orcamento(LIMITE[jogo]);
  const antes = Object.values(a.contas).reduce((n, c) => n + c.p.length, 0);
  const medidas = novasMedidas();
  await contextoColeta.run({ jogo, medidas }, async () => {
    if (jogo === "wc3") await wc3(a, lista, o);
    else if (jogo === "aoe4") await aoe4(a, lista, o);
    else await worldsEdge(jogo, a, lista, o);
  });
  a.atualizadoEm = new Date().toISOString();
  a.fonte = FONTE[jogo];
  gravar(a);
  const depois = Object.values(a.contas).reduce((n, c) => n + c.p.length, 0);
  const completas = Object.values(a.contas).filter((c) => c.completo).length;
  console.log(
    `${jogo}: ${o.usadas} chamadas, ${depois - antes} partidas novas, ${depois} no total, ${Object.keys(a.contas).length} contas (${completas} com a busca para trás completa), ${a.rivais.length} adversários`,
  );
}

async function main() {
  const pedidos = process.argv.slice(2).filter((x): x is JogoPartidas => (JOGOS as string[]).includes(x));
  const jogos = pedidos.length ? pedidos : JOGOS;
  // Cada jogo é independente: a falha de um não impede os outros.
  const r = await Promise.allSettled(jogos.map(coletar));
  r.forEach((x, i) => {
    if (x.status === "rejected") console.error(`${jogos[i]}: FALHOU: ${(x.reason as Error)?.message ?? x.reason}`);
  });
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
