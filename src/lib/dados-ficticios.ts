// DADOS FICTÍCIOS. Nenhum nick, ELO ou partida aqui é real.
// Os nicks são inventados (fauna, flora e folclore brasileiros) para não
// confundir com jogadores reais. Este módulo será trocado pelos adaptadores
// de cada fonte (W3Champions, aoe4world, API da Relic etc.) quando elas
// forem verificadas.

import { criarRng, hashTexto } from "./aleatorio";
import { JOGOS } from "./jogos";
import type { Conta, EntradaRanking, Jogador, JogoId, Snapshot } from "./tipos";

/** Momento da coleta mais recente nos dados de exemplo. */
export const AGORA = new Date("2026-11-28T06:00:00Z");

/** Intervalo entre coletas, como previsto na documentação (a cada 6 horas). */
export const HORAS_ENTRE_COLETAS = 6;

const DIAS_DE_HISTORICO = 31;
const TOTAL_SNAPSHOTS = (DIAS_DE_HISTORICO * 24) / HORAS_ENTRE_COLETAS + 1;
const CONTAS_POR_JOGO = 30;

const NICKS = [
  "TatuDoCerrado", "SabiaLaranja", "JabutiVeloz", "CapivaraZen", "CurupiraRush",
  "IpeAmarelo", "PequiAtomico", "BoitataMicro", "AraraMacro", "SaciFastCastle",
  "TucanoTorre", "QuatiBoom", "MandacaruGG", "PiraruTech", "SiriemaScout",
  "GuaxinimBR", "JacareTanque", "CajuBlitz", "MicoLeaoMicro", "LoboGuaraGG",
  "TamanduaTank", "AcaiRush", "SucuriSiege", "JaguatiricaBR", "PacaPeao",
  "BemTeViBuild", "CarcaraScout", "IaraNaval", "MaracujaMeta", "CupuacuCastle",
  "BuritiBoom", "CalangoCombo", "TuiuiuTech", "MacaxeiraMacro", "JenipapoGG",
  "UirapuruAPM", "CaninanaAOE", "SeringueiraBR", "AnumPreto", "GaviaoReal",
  "CutiaRapida", "PitangaPush",
];

const BASE: Record<JogoId, { elo: number; passo: number; mundial: number }> = {
  wc3: { elo: 2480, passo: 26, mundial: 0.55 },
  aom: { elo: 2010, passo: 22, mundial: 0.7 },
  aoe2: { elo: 2290, passo: 24, mundial: 1.6 },
  aoe4: { elo: 1920, passo: 21, mundial: 1.1 },
};

const SEMENTE: Record<JogoId, number> = { wc3: 11, aom: 23, aoe2: 37, aoe4: 51 };

function slugDe(nick: string) {
  return nick.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

// Estados fictícios, sorteados pelo nick, só para mostrar o selo de UF.
const UFS = ["SP", "SP", "SP", "RJ", "RJ", "MG", "MG", "RS", "PR", "SC", "BA", "PE", "CE", "DF", "GO", "PA", "AM", "ES"];

export const JOGADORES: Jogador[] = NICKS.map((nick, i) => ({
  id: `j${i + 1}`,
  slug: slugDe(nick),
  nick,
  pais: "BR",
  uf: UFS[hashTexto(nick + "uf") % UFS.length],
  // Quando a fonte real trouxer a foto, ela entra aqui e o avatar passa a usá-la.
  fotoUrl: null,
  verificado: hashTexto(nick) % 3 !== 0,
}));

function horario(indice: number) {
  const horasAtras = (TOTAL_SNAPSHOTS - 1 - indice) * HORAS_ENTRE_COLETAS;
  return new Date(AGORA.getTime() - horasAtras * 3600_000).toISOString();
}

interface SerieConta {
  conta: Conta;
  /** ELO por snapshot; null antes de a conta entrar no ranking. */
  elo: (number | null)[];
  vitorias: number[];
  derrotas: number[];
}

function gerarJogo(jogoId: JogoId) {
  const jogo = JOGOS.find((j) => j.id === jogoId)!;
  const rng = criarRng(SEMENTE[jogoId] * 7919);
  const { elo: base, passo, mundial } = BASE[jogoId];
  const escolhidos = rng.embaralhar(JOGADORES).slice(0, CONTAS_POR_JOGO);

  // Três contas entram no ranking no meio do histórico, para aparecerem como "novo".
  const estreias = new Map<number, number>([
    [8 + rng.inteiro(0, 6), TOTAL_SNAPSHOTS - rng.inteiro(3, 20)],
    [16 + rng.inteiro(0, 6), TOTAL_SNAPSHOTS - rng.inteiro(30, 70)],
    [24 + rng.inteiro(0, 4), TOTAL_SNAPSHOTS - rng.inteiro(8, 26)],
  ]);

  const series: SerieConta[] = escolhidos.map((jogador, i) => {
    const conta: Conta = {
      id: `${jogoId}-${jogador.id}`,
      jogadorId: jogador.id,
      jogoId,
      idExterno: `exemplo-${jogoId}-${1000 + hashTexto(jogador.nick + jogoId) % 9000}`,
      nickNoJogo: jogador.nick,
      faccaoPrincipal: rng.escolher(jogo.faccoes),
    };
    const inicio = estreias.get(i) ?? 0;
    const tendencia = rng.normal() * 1.4;
    const volatilidade = 5 + rng.proximo() * 9;
    // O ELO final fica perto da posição planejada; o histórico é reconstruído para trás.
    let atual = base - i * passo - rng.inteiro(0, Math.round(passo * 0.6));
    const elo: (number | null)[] = new Array(TOTAL_SNAPSHOTS).fill(null);
    for (let k = TOTAL_SNAPSHOTS - 1; k >= inicio; k--) {
      elo[k] = Math.round(atual);
      atual -= tendencia + rng.normal() * volatilidade;
    }
    const vitorias: number[] = new Array(TOTAL_SNAPSHOTS).fill(0);
    const derrotas: number[] = new Array(TOTAL_SNAPSHOTS).fill(0);
    let v = rng.inteiro(120, 520);
    let d = Math.round(v * (0.55 + rng.proximo() * 0.35));
    for (let k = inicio; k < TOTAL_SNAPSHOTS; k++) {
      const anterior = k > inicio ? elo[k - 1]! : elo[k]!;
      const delta = elo[k]! - anterior;
      const jogos = rng.inteiro(0, 3);
      const ganhas = Math.max(0, Math.min(jogos, Math.round(jogos / 2 + delta / 25)));
      v += ganhas;
      d += jogos - ganhas;
      vitorias[k] = v;
      derrotas[k] = d;
    }
    return { conta, elo, vitorias, derrotas };
  });

  const snapshots: Snapshot[] = [];
  for (let k = 0; k < TOTAL_SNAPSHOTS; k++) {
    const presentes = series.filter((s) => s.elo[k] !== null).sort((a, b) => b.elo[k]! - a.elo[k]!);
    const entradas: EntradaRanking[] = presentes.map((s, i) => ({
      contaId: s.conta.id,
      posicaoBR: i + 1,
      posicaoMundial: Math.max(1, Math.round(6 + (base + 40 - s.elo[k]!) * mundial)),
      elo: s.elo[k]!,
      vitorias: s.vitorias[k],
      derrotas: s.derrotas[k],
    }));
    snapshots.push({ id: `${jogoId}-${k}`, jogoId, modo: "1v1", coletadoEm: horario(k), entradas });
  }

  return { contas: series.map((s) => s.conta), snapshots };
}

const GERADOS = Object.fromEntries(JOGOS.map((j) => [j.id, gerarJogo(j.id)])) as Record<
  JogoId,
  { contas: Conta[]; snapshots: Snapshot[] }
>;

export const CONTAS: Conta[] = JOGOS.flatMap((j) => GERADOS[j.id].contas);

export function snapshotsDoJogo(jogoId: JogoId): Snapshot[] {
  return GERADOS[jogoId].snapshots;
}

export interface Partida {
  vitoria: boolean;
  adversario: string;
  mapa: string;
  horasAtras: number;
  variacaoElo: number;
}

/** Últimas partidas de exemplo para o perfil. */
export function partidasFicticias(conta: Conta, quantidade = 6): Partida[] {
  const jogo = JOGOS.find((j) => j.id === conta.jogoId)!;
  const rng = criarRng(hashTexto(conta.id));
  const rivais = GERADOS[conta.jogoId].contas.filter((c) => c.id !== conta.id);
  let horas = rng.inteiro(1, 4);
  return Array.from({ length: quantidade }, () => {
    const vitoria = rng.proximo() < 0.56;
    const partida: Partida = {
      vitoria,
      adversario: rng.proximo() < 0.55 ? rng.escolher(rivais).nickNoJogo : "Adversário estrangeiro",
      mapa: rng.escolher(jogo.mapas),
      horasAtras: horas,
      variacaoElo: (vitoria ? 1 : -1) * rng.inteiro(8, 24),
    };
    horas += rng.inteiro(1, 7);
    return partida;
  });
}
