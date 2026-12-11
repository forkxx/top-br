// Dados reais, lidos da pasta `dados/` no build (o site é estático).
// A coleta (scripts/coletar.ts, rodando no GitHub Actions) grava um snapshot por jogo a cada
// 6 horas; aqui eles viram as estruturas que as telas usam (Jogador, Conta, Snapshot).
//
// Quem entra no ranking (regra em dados/jogadores.json, fácil de trocar):
// - "pais": toda conta com país BR no perfil da fonte, mais as contas da lista curada,
//   menos as da lista de exclusão;
// - "lista": só as contas da lista curada.
// A lista curada também junta contas de jogos diferentes num mesmo jogador e define
// nick, UF e foto. Quem está nela aparece como "verificado".

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fotoGrande } from "./foto-grande";
import { join } from "node:path";
import type { Conta, EntradaRanking, Jogador, JogoId, Snapshot } from "./tipos";
import type { EntradaColetada, EstadoColeta, ListaCurada, SnapshotColetado } from "./tipos-coleta";
import { expandirSnapshot, type PerfisDoJogo, type SnapshotCompacto } from "./formato-snapshot";

const JOGOS_IDS: JogoId[] = ["wc3", "aom", "aoe2", "aoe4", "sc2"];
const PASTA = join(process.cwd(), "dados");

/** Intervalo entre coletas do workflow agendado. */
export { HORAS_ENTRE_COLETAS, HORAS_ENTRE_COLETAS_POR_JOGO, TEXTO_RITMO } from "./agenda-coleta";

function lerJson<T>(arquivo: string, padrao: T): T {
  return existsSync(arquivo) ? (JSON.parse(readFileSync(arquivo, "utf8")) as T) : padrao;
}

export const LISTA: ListaCurada = {
  regra: "pais",
  jogadores: [],
  excluir: [],
  ...lerJson<Partial<ListaCurada>>(join(PASTA, "jogadores.json"), {}),
};

/**
 * Cartões de jogador ligados sob demanda (`dados/cartoes-jogador.json`): gerar 7 PNGs para cada jogador
 * de todos os jogos deixava o build com quase uma hora. Chave "jogo|slug"; lista vazia = desligado.
 */
export const CARTOES_DE_JOGADOR = new Set(
  lerJson<{ jogadores?: { jogo: string; slug: string }[] }>(join(PASTA, "cartoes-jogador.json"), {}).jogadores?.map(
    (j) => `${j.jogo}|${j.slug.toLowerCase()}`,
  ) ?? [],
);

export const ESTADO: EstadoColeta = lerJson<EstadoColeta>(join(PASTA, "estado.json"), {});

function lerSnapshots(jogo: JogoId): SnapshotColetado[] {
  const pasta = join(PASTA, "snapshots", jogo);
  if (!existsSync(pasta)) return [];
  // Formato compacto (desde 30/11/2026): nick e foto vêm de dados/perfis/<jogo>.json.
  const perfis = lerJson<PerfisDoJogo>(join(PASTA, "perfis", `${jogo}.json`), {});
  return readdirSync(pasta)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => lerJson<SnapshotColetado | SnapshotCompacto | null>(join(pasta, f), null))
    .map((s) => (s ? expandirSnapshot(s, perfis) : null))
    .filter((s): s is SnapshotColetado => !!s && Array.isArray(s.entradas))
    .map((s) => ({ ...s, entradas: s.entradas.map((e) => ({ ...e, nick: limparNick(e.nick), avatar: fotoGrande(e.avatar) })) }))
    .sort((a, b) => a.coletadoEm.localeCompare(b.coletadoEm));
}

/**
 * Alguns nicks do Age of Mythology vêm com marcação de cor do jogo ("<color=0,1,1,0,0,.4>Kalash",
 * "<color8,88,88>Shalnak"). A marcação sai do nick em todo o site, nos cartões e no slug.
 */
export function limparNick(nick: string) {
  const limpo = nick.replace(/<\/?(?:color|size|b|i|u|s)(?:[=\s\d#][^>]*)?>/gi, "").trim();
  return limpo || nick;
}

/**
 * Só os snapshots da fonte atual do jogo. Quando a fonte muda (SC2: SC2Pulse → CBSC2 em 29/11/2026),
 * os ids das contas mudam e misturar as duas criaria jogadores duplicados e variações sem sentido.
 * Os snapshots antigos ficam na pasta, só não entram no site.
 */
function daFonteAtual(lista: SnapshotColetado[]) {
  const atual = lista.at(-1)?.fonte;
  return lista.filter((s) => s.fonte === atual);
}

const BRUTOS = Object.fromEntries(JOGOS_IDS.map((j) => [j, daFonteAtual(lerSnapshots(j))])) as Record<JogoId, SnapshotColetado[]>;

/** Foto genérica de "sem avatar" das fontes conta como sem foto (o site mostra o ícone de interrogação). */
const foto = (url: string | null) => (url && !url.includes("missing_avatar") ? url : null);

const chave = (jogo: JogoId, idExterno: string) => `${jogo}:${idExterno.toLowerCase()}`;

const curadoPorConta = new Map<string, number>();
LISTA.jogadores.forEach((j, i) => j.contas.forEach((c) => curadoPorConta.set(chave(c.jogo, c.idExterno), i)));
const excluidas = new Set(LISTA.excluir.map((c) => chave(c.jogo, c.idExterno)));

// Contas da mesma pessoa (`mesmaPessoa` na lista): vale o ELO da aparição mais recente de cada conta
// nas coletas; todas menos a de ELO mais alto entram na exclusão. No SC2, conta com MMR desta
// temporada ganha de conta com MMR de temporada anterior, qualquer que seja o MMR.
// Antes de tudo, conta que está na coleta mais recente ganha de conta que sumiu do ranking da fonte
// (ex.: AoE2, Oni.dogao parado com 2848 saiu do ranking em 09/12/2026 e escondia o Oni.doguinho,
// a conta que o Dogão usa agora; o grupo inteiro sumia do ranking).
{
  const recente = new Map<string, { elo: number; antiga: boolean; naAtual: boolean }>();
  for (const jogo of JOGOS_IDS) {
    const atual = BRUTOS[jogo].at(-1);
    for (const s of BRUTOS[jogo])
      for (const e of s.entradas) recente.set(chave(jogo, e.idExterno), { elo: e.elo, antiga: !!e.temporadaAnterior, naAtual: s === atual });
  }
  // Contas que só aparecem no top mundial (estrangeiros, ex.: Jens e mayhem no WC3): vale o ELO da coleta atual dele.
  for (const jogo of JOGOS_IDS) {
    const t = lerJson<{ entradas?: { idExterno: string; elo: number }[] }>(join(PASTA, "mundial", `${jogo}.json`), {});
    for (const e of t.entradas ?? []) if (!recente.has(chave(jogo, e.idExterno))) recente.set(chave(jogo, e.idExterno), { elo: e.elo, antiga: false, naAtual: true });
  }
  const ganha = (a: string, b: string) => {
    const x = recente.get(a)!;
    const y = recente.get(b)!;
    if (x.naAtual !== y.naAtual) return x.naAtual;
    return x.antiga !== y.antiga ? !x.antiga : x.elo > y.elo;
  };
  for (const g of LISTA.mesmaPessoa ?? []) {
    const ks = g.contas.map((id) => chave(g.jogo, id)).filter((k) => recente.has(k));
    const melhor = ks.reduce<string | null>((m, k) => (m === null || ganha(k, m) ? k : m), null);
    for (const k of ks) if (k !== melhor) excluidas.add(k);
  }
}

// Nick principal do grupo `mesmaPessoa` (quando definido): vale para qualquer conta do grupo,
// para o nome não mudar quando a conta que fica é outra (ex.: SC2, conta "Isadora" do MasTeR).
const nickPrincipal = new Map<string, string>();
for (const g of LISTA.mesmaPessoa ?? []) if (g.nick) for (const id of g.contas) nickPrincipal.set(chave(g.jogo, id), g.nick);

/** Nick a mostrar para a conta: o principal do grupo `mesmaPessoa`, se houver, ou o do jogo. */
export function nickExibido(jogo: JogoId, idExterno: string, nick: string) {
  return nickPrincipal.get(chave(jogo, idExterno)) ?? nick;
}

// País corrigido à mão (`paisCorrigido` na lista): vale sobre o que a fonte informar.
const paisManual = new Map((LISTA.paisCorrigido ?? []).map((c) => [chave(c.jogo, c.idExterno), c.pais.toLowerCase()]));

/** País a mostrar para a conta: o corrigido à mão, se houver, ou o da fonte. */
export function paisExibido(jogo: JogoId, idExterno: string, pais: string | null | undefined) {
  return paisManual.get(chave(jogo, idExterno)) ?? pais ?? null;
}

/** Conta na lista de exclusão (não brasileiro, conta extra ou hacker): fica fora também do top mundial. */
export function contaExcluida(jogo: JogoId, idExterno: string) {
  return excluidas.has(chave(jogo, idExterno));
}

function entra(jogo: JogoId, e: EntradaColetada) {
  const k = chave(jogo, e.idExterno);
  if (curadoPorConta.has(k)) return true;
  if (excluidas.has(k) || LISTA.regra === "lista") return false;
  return e.pais === "br";
}

export function slugDe(texto: string) {
  const s = texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return s || "jogador";
}

// Última aparição de cada conta que entra no ranking (nick, facção e foto mais recentes).
const ultima = new Map<string, { jogo: JogoId; e: EntradaColetada }>();
for (const jogo of JOGOS_IDS) {
  for (const s of BRUTOS[jogo]) {
    for (const e of s.entradas) if (entra(jogo, e)) {
      const k = chave(jogo, e.idExterno);
      const antes = ultima.get(k);
      ultima.set(k, { jogo, e: { ...e, nick: nickExibido(jogo, e.idExterno, e.nick), faccao: e.faccao ?? antes?.e.faccao ?? null, avatar: foto(e.avatar) ?? antes?.e.avatar ?? null } });
    }
  }
}

/**
 * Contas repetidas: o mesmo jogador às vezes aparece com mais de uma conta no mesmo jogo (no SC2,
 * a ladder da CBSC2 lista uma entrada por conta da Battle.net; nos outros, contas secundárias).
 * Pedido do Max: fica só a conta de MMR mais alto de cada nick por jogo; as outras saem do ranking,
 * do histórico e da lista de jogadores. O grupo é o jogador curado (quando houver) ou o nick, sem
 * diferenciar maiúsculas. Nicks "código de barras" (só l, I, | e 1) ficam de fora da regra, porque
 * muita gente diferente usa o mesmo.
 */
const codigoDeBarras = (nick: string) => /^[lI|1]+$/.test(nick.trim());
function grupoDaConta(jogo: JogoId, k: string, e: EntradaColetada) {
  const curado = curadoPorConta.get(k);
  if (curado !== undefined) return `${jogo}|lista-${curado}`;
  const nick = e.nick.trim().toLowerCase();
  if (!nick || codigoDeBarras(e.nick) || nick === "sem nome") return `${jogo}|conta|${k}`;
  return `${jogo}|nick|${nick}`;
}
const melhorDoGrupo = new Map<string, { k: string; elo: number }>();
for (const [k, { jogo, e }] of ultima) {
  const g = grupoDaConta(jogo, k, e);
  const antes = melhorDoGrupo.get(g);
  if (!antes || e.elo > antes.elo) melhorDoGrupo.set(g, { k, elo: e.elo });
}
const repetidas = new Set<string>();
for (const [k, { jogo, e }] of ultima) if (melhorDoGrupo.get(grupoDaConta(jogo, k, e))?.k !== k) repetidas.add(k);
for (const k of repetidas) ultima.delete(k);

const usados = new Set<string>();
function slugLivre(base: string, alternativas: string[]) {
  for (const s of [base, ...alternativas]) {
    if (!usados.has(s)) {
      usados.add(s);
      return s;
    }
  }
  let i = 2;
  while (usados.has(`${base}-${i}`)) i++;
  usados.add(`${base}-${i}`);
  return `${base}-${i}`;
}

export const JOGADORES: Jogador[] = [];
export const CONTAS: Conta[] = [];
const contaPorChave = new Map<string, string>();

// Primeiro os jogadores da lista curada, que têm prioridade nos slugs.
LISTA.jogadores.forEach((j, i) => {
  const contas = j.contas.map((c) => ultima.get(chave(c.jogo, c.idExterno))).filter((x) => x !== undefined);
  const id = `lista-${i}`;
  JOGADORES.push({
    id,
    slug: slugLivre(j.slug ? slugDe(j.slug) : slugDe(j.nick), []),
    nick: j.nick,
    pais: "BR",
    uf: j.uf ?? "",
    fotoUrl: j.fotoUrl ?? contas.find((c) => c.e.avatar)?.e.avatar ?? null,
    verificado: true,
  });
});

for (const [k, { jogo, e }] of ultima) {
  const indiceCurado = curadoPorConta.get(k);
  let jogadorId: string;
  if (indiceCurado !== undefined) {
    jogadorId = `lista-${indiceCurado}`;
  } else {
    jogadorId = `${jogo}-${e.idExterno}`;
    const base = slugDe(e.nick);
    JOGADORES.push({
      id: jogadorId,
      slug: slugLivre(base, [`${base}-${jogo}`, `${base}-${jogo}-${slugDe(e.idExterno)}`]),
      nick: e.nick,
      pais: "BR",
      uf: "",
      fotoUrl: e.avatar,
      verificado: false,
    });
  }
  const contaId = `${jogo}-${slugDe(e.idExterno)}`;
  contaPorChave.set(k, contaId);
  CONTAS.push({ id: contaId, jogadorId, jogoId: jogo, idExterno: e.idExterno, idPerfil: e.idPerfil ?? null, nickNoJogo: e.nick, faccaoPrincipal: e.faccao ?? "" });
}

// No WC3 cada raça tem o próprio MMR. Se a raça principal da conta mudou, nas coletas em que
// ela aparecia com outra raça vale o MMR que a raça atual tinha ali (a coleta guarda as outras
// raças em `outrasRacas`), para a variação comparar raça com raça e o jogador não virar "novo".
// Só quando a coleta não tem o MMR da raça atual é que ela fica de fora do histórico da conta.
function naRacaAtual(jogo: JogoId, e: EntradaColetada): EntradaColetada | null {
  if (jogo !== "wc3" || !e.faccao) return e;
  const atual = ultima.get(chave(jogo, e.idExterno))?.e.faccao;
  if (!atual || atual === e.faccao) return e;
  const mesma = e.outrasRacas?.find((o) => o.faccao === atual);
  if (!mesma) return null;
  const outras = [
    { faccao: e.faccao, elo: e.elo, vitorias: e.vitorias, derrotas: e.derrotas, ...(e.nivel !== undefined ? { nivel: e.nivel } : {}) },
    ...(e.outrasRacas ?? []).filter((o) => o.faccao !== atual),
  ].sort((a, b) => b.elo - a.elo);
  // A posição mundial da coleta era a da outra raça; para a raça atual ela não é conhecida. O nível também
  // passa a ser o da raça atual (ausente quando a coleta ainda não gravava o nível das outras raças).
  const { nivel: _nivel, ...resto } = e;
  void _nivel;
  return {
    ...resto,
    faccao: atual,
    elo: mesma.elo,
    vitorias: mesma.vitorias,
    derrotas: mesma.derrotas,
    posicaoMundial: null,
    outrasRacas: outras,
    ...(mesma.nivel !== undefined ? { nivel: mesma.nivel } : {}),
  };
}

export interface InfoSnapshot {
  temporada: string | null;
  reconstruido: boolean;
  fonte: string;
}

const SNAPSHOTS = {} as Record<JogoId, Snapshot[]>;
const INFO = new Map<string, InfoSnapshot>();

for (const jogo of JOGOS_IDS) {
  SNAPSHOTS[jogo] = BRUTOS[jogo].map((s, i) => {
    const entradas: EntradaRanking[] = s.entradas
      .filter((e) => entra(jogo, e) && !repetidas.has(chave(jogo, e.idExterno)))
      .map((e) => naRacaAtual(jogo, e))
      .filter((e): e is EntradaColetada => e !== null)
      .sort((a, b) => b.elo - a.elo)
      .map((e, pos) => ({
        contaId: contaPorChave.get(chave(jogo, e.idExterno))!,
        posicaoBR: pos + 1,
        posicaoMundial: e.posicaoMundial,
        elo: e.elo,
        vitorias: e.vitorias,
        derrotas: e.derrotas,
        ...(e.outrasRacas?.length ? { outrasRacas: e.outrasRacas } : {}),
        ...(typeof e.nivel === "number" ? { nivel: e.nivel } : {}),
      }));
    const id = `${jogo}-${i}`;
    INFO.set(id, { temporada: s.temporada, reconstruido: !!s.reconstruido, fonte: s.fonte });
    return { id, jogoId: jogo, modo: "1v1", coletadoEm: s.coletadoEm, entradas };
  });
}

/** Snapshots do jogo, do mais antigo ao mais recente. Lista vazia se a coleta ainda não rodou. */
export function snapshotsDoJogo(jogoId: JogoId): Snapshot[] {
  return SNAPSHOTS[jogoId];
}

export function infoDoSnapshot(id: string): InfoSnapshot | undefined {
  return INFO.get(id);
}

/** Nome da fonte da coleta mais recente do jogo (para o crédito). */
export function fonteDoJogo(jogoId: JogoId): string | null {
  const lista = BRUTOS[jogoId];
  return lista.length ? lista[lista.length - 1].fonte : null;
}

/**
 * Facção (raça) da conta em cada coleta, direto dos snapshots da fonte atual, sem o filtro de
 * raça do histórico. Serve à linha do tempo do perfil para mostrar trocas de raça.
 */
export function faccoesDaConta(jogoId: JogoId, idExterno: string): { coletadoEm: string; faccao: string | null }[] {
  const k = idExterno.toLowerCase();
  const saida: { coletadoEm: string; faccao: string | null }[] = [];
  for (const s of BRUTOS[jogoId]) {
    const e = s.entradas.find((x) => x.idExterno.toLowerCase() === k);
    if (e && entra(jogoId, e)) saida.push({ coletadoEm: s.coletadoEm, faccao: e.faccao });
  }
  return saida;
}

/** Contas da coleta mais recente do jogo que estão com o MMR de uma temporada anterior (SC2, ladder da CBSC2). */
export function contasDeTemporadaAnterior(jogoId: JogoId): number {
  const lista = BRUTOS[jogoId];
  const s = lista[lista.length - 1];
  return s ? s.entradas.filter((e) => e.temporadaAnterior && !contaExcluida(jogoId, e.idExterno)).length : 0;
}
