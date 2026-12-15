// Confrontos das contas brasileiras: contra quem cada uma mais ganhou e mais perdeu ELO em 24 horas,
// 7 dias, 30 dias, 1 ano e em todo o histórico guardado (dados/partidas/<jogo>.json, gravado pela coleta de
// partidas, scripts/partidas.ts). Lido no build.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CONTAS, JOGADORES, LISTA, nickExibido, paisExibido } from "./dados";
import {
  PERIODOS_CONFRONTO,
  confrontos,
  extremos,
  type ArquivoPartidas,
  type Confronto,
  type PartidaGuardada,
  type PeriodoConfronto,
} from "./formato-partidas";
import type { Conta, JogoId } from "./tipos";

export { PERIODOS_CONFRONTO, type PeriodoConfronto };

/** Jogos cuja fonte informa as partidas com adversário e ELO. O SC2 (ladder da CBSC2) não informa. */
export const JOGOS_COM_PARTIDAS: JogoId[] = ["wc3", "aoe4", "aoe2", "aom"];

/** O que a fonte de cada jogo permite, em uma frase para o perfil. */
export const ALCANCE_DA_FONTE: Record<JogoId, string> = {
  wc3: "A W3Champions mostra todas as partidas desde a primeira temporada; o Top BR vai buscando as antigas aos poucos.",
  aoe4: "O aoe4world mostra as partidas de cada conta; o Top BR guarda até 1 ano para trás.",
  aoe2: "A API do jogo só mostra as partidas mais recentes de cada conta; o histórico vale desde que o Top BR começou a guardar.",
  aom: "A API do jogo só mostra as partidas mais recentes de cada conta; o histórico vale desde que o Top BR começou a guardar.",
  sc2: "A ladder da CBSC2 não informa as partidas (nem o adversário de cada uma), então não dá para saber contra quem o MMR foi ganho ou perdido.",
};

const PASTA = join(process.cwd(), "dados", "partidas");
const ARQUIVOS = new Map<JogoId, ArquivoPartidas>();
for (const jogo of JOGOS_COM_PARTIDAS) {
  const f = join(PASTA, `${jogo}.json`);
  if (existsSync(f)) ARQUIVOS.set(jogo, JSON.parse(readFileSync(f, "utf8")) as ArquivoPartidas);
}

const chave = (jogo: JogoId, id: string) => `${jogo}:${id.toLowerCase()}`;

// Conta brasileira do site por id na fonte (para o adversário virar link para o perfil).
const slugPorJogador = new Map(JOGADORES.map((j) => [j.id, j.slug]));
const slugPorConta = new Map(CONTAS.map((c) => [chave(c.jogoId, c.idExterno), slugPorJogador.get(c.jogadorId)!]));

// Contas da mesma pessoa (`mesmaPessoa`): as partidas de todas contam para a conta que aparece no site.
const grupoPorConta = new Map<string, string[]>();
for (const g of LISTA.mesmaPessoa ?? []) for (const id of g.contas) grupoPorConta.set(chave(g.jogo, id), g.contas);

export interface Adversario {
  nick: string;
  /** País em minúsculas (código de 2 letras), ou null. */
  pais: string | null;
  /** Perfil no Top BR, quando o adversário é uma conta brasileira do ranking. */
  slug: string | null;
  saldo: number;
  vitorias: number;
  derrotas: number;
}

/** Filtro dos adversários: todos, só brasileiros ou só estrangeiros (país da fonte; sem país conta como estrangeiro). */
export type OrigemAdversario = "todos" | "br" | "int";
export const ORIGENS: OrigemAdversario[] = ["todos", "br", "int"];

export interface ListaConfrontos {
  partidas: number;
  ganhou: Adversario[];
  perdeu: Adversario[];
}

export interface ConfrontosPeriodo {
  periodo: PeriodoConfronto;
  /** Por origem do adversário. */
  por: Record<OrigemAdversario, ListaConfrontos>;
  /** O histórico guardado começa depois do início do período: vale só desde essa data (ISO). */
  parcialDesde: string | null;
}

export type ConfrontosConta =
  | { estado: "sem-fonte" }
  | { estado: "sem-dados" }
  | { estado: "ok"; periodos: ConfrontosPeriodo[]; desde: string | null; atualizadoEm: string };

function adversario(a: ArquivoPartidas, jogo: JogoId, c: Confronto): Adversario {
  const [id, nick, pais] = a.rivais[c.rival];
  return {
    nick: nickExibido(jogo, id, nick),
    pais: paisExibido(jogo, id, pais),
    slug: slugPorConta.get(chave(jogo, id)) ?? null,
    saldo: c.saldo,
    vitorias: c.vitorias,
    derrotas: c.derrotas,
  };
}

const paisDoRival = (a: ArquivoPartidas, jogo: JogoId, c: Confronto) => paisExibido(jogo, a.rivais[c.rival][0], a.rivais[c.rival][2]);

/** Partidas guardadas da conta (com as das outras contas da mesma pessoa) e desde quando valem. */
function partidasDaConta(a: ArquivoPartidas, conta: Conta): { p: PartidaGuardada[]; desde: string | null } | null {
  const ids = grupoPorConta.get(chave(conta.jogoId, conta.idExterno)) ?? [conta.idExterno];
  const achadas = ids.map((id) => a.contas[id]).filter((x) => x !== undefined);
  const principal = a.contas[conta.idExterno];
  if (!principal || (principal.checadoEm.startsWith("1970") && principal.p.length === 0)) return null;
  const p = achadas.flatMap((x) => x.p).sort((x, y) => x[0] - y[0]);
  return { p, desde: principal.desde };
}

const inicioDoPeriodo = (refS: number, dias: number | null) => (dias === null ? 0 : refS - dias * 86_400);

/** Confrontos da conta em cada período (24 horas, 48 horas, 7 dias, 30 dias, 1 ano e tudo). */
export function confrontosDaConta(conta: Conta, max = 3): ConfrontosConta {
  if (!JOGOS_COM_PARTIDAS.includes(conta.jogoId)) return { estado: "sem-fonte" };
  const a = ARQUIVOS.get(conta.jogoId);
  const dados = a ? partidasDaConta(a, conta) : null;
  if (!a || !dados) return { estado: "sem-dados" };
  const refS = Date.parse(a.atualizadoEm) / 1000;
  const desdeS = dados.desde ? Date.parse(dados.desde) / 1000 : null;
  const periodos = PERIODOS_CONFRONTO.map(({ id, dias }) => {
    const inicio = inicioDoPeriodo(refS, dias);
    const todos = confrontos(dados.p, inicio);
    const ehBr = (c: Confronto) => paisDoRival(a, conta.jogoId, c) === "br";
    const montar = (lista: Confronto[]): ListaConfrontos => {
      const { ganhou, perdeu } = extremos(lista, max);
      return {
        partidas: lista.reduce((n, c) => n + c.vitorias + c.derrotas, 0),
        ganhou: ganhou.map((c) => adversario(a, conta.jogoId, c)),
        perdeu: perdeu.map((c) => adversario(a, conta.jogoId, c)),
      };
    };
    return {
      periodo: id,
      por: { todos: montar(todos), br: montar(todos.filter(ehBr)), int: montar(todos.filter((c) => !ehBr(c))) },
      // Folga de 1 dia (3 horas no período de 24 horas, o intervalo da coleta).
      parcialDesde: desdeS !== null && desdeS > inicio + (dias === 1 ? 3 * 3_600 : 86_400) ? dados.desde : null,
    };
  });
  return { estado: "ok", periodos, desde: dados.desde, atualizadoEm: a.atualizadoEm };
}

/** Uma rivalidade do cartão "Nêmesis": o adversário que mais tirou ELO de uma conta brasileira. */
export interface Rivalidade {
  conta: Conta;
  nemesis: Adversario;
}

/**
 * Cartão "Nêmesis": para cada conta do ranking BR, o adversário que mais tirou ELO dela no período;
 * as maiores perdas primeiro. `contas` vem na ordem do ranking (desempate pela posição).
 */
export function nemesisDoJogo(jogo: JogoId, contas: Conta[], periodo: PeriodoConfronto, origem: OrigemAdversario = "todos", max = 8): Rivalidade[] {
  const a = ARQUIVOS.get(jogo);
  if (!a) return [];
  const dias = PERIODOS_CONFRONTO.find((p) => p.id === periodo)!.dias;
  const inicio = inicioDoPeriodo(Date.parse(a.atualizadoEm) / 1000, dias);
  const saida: Rivalidade[] = [];
  for (const conta of contas) {
    const dados = partidasDaConta(a, conta);
    if (!dados) continue;
    const lista = confrontos(dados.p, inicio).filter((c) => origem === "todos" || (paisDoRival(a, jogo, c) === "br") === (origem === "br"));
    const pior = extremos(lista, 1).perdeu[0];
    if (pior) saida.push({ conta, nemesis: adversario(a, jogo, pior) });
  }
  return saida.sort((x, y) => x.nemesis.saldo - y.nemesis.saldo).slice(0, max);
}

/** Quando as partidas do jogo foram lidas pela última vez (ISO), ou null. */
export function partidasAtualizadasEm(jogo: JogoId): string | null {
  return ARQUIVOS.get(jogo)?.atualizadoEm ?? null;
}
