// Leitura e gravação da pasta `dados/`.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { JogoId } from "../../src/lib/tipos.ts";
import type { EstadoColeta, ListaCurada, SnapshotColetado, TopoMundialColetado } from "../../src/lib/tipos-coleta.ts";
import { atualizarPerfis, cabecalhoCompacto, expandirSnapshot, linhaCompacta, type PerfisDoJogo } from "../../src/lib/formato-snapshot.ts";

export const PASTA_DADOS = join(process.cwd(), "dados");
const ARQ_ESTADO = join(PASTA_DADOS, "estado.json");
const ARQ_LISTA = join(PASTA_DADOS, "jogadores.json");

/** Snapshots mais velhos que isso viram um ponto por dia em `dados/historico/<jogo>.json`. */
export const DIAS_DE_SNAPSHOTS = 35;

function lerJson<T>(arquivo: string, padrao: T): T {
  if (!existsSync(arquivo)) return padrao;
  return JSON.parse(readFileSync(arquivo, "utf8")) as T;
}

function gravarJson(arquivo: string, dados: unknown) {
  writeFileSync(arquivo, JSON.stringify(dados, null, 2) + "\n");
}

export function lerLista(): ListaCurada {
  return lerJson<ListaCurada>(ARQ_LISTA, { regra: "pais", jogadores: [], excluir: [] });
}

/** Contas da lista curada de um jogo (as que a coleta precisa buscar mesmo sem bandeira BR). */
export function contasCuradas(jogo: JogoId): string[] {
  return lerLista().jogadores.flatMap((j) => j.contas.filter((c) => c.jogo === jogo).map((c) => c.idExterno));
}

export function lerEstado(): EstadoColeta {
  return lerJson<EstadoColeta>(ARQ_ESTADO, {});
}

export function gravarEstado(estado: EstadoColeta) {
  gravarJson(ARQ_ESTADO, estado);
}

export function pastaSnapshots(jogo: JogoId) {
  return join(PASTA_DADOS, "snapshots", jogo);
}

export function nomeDoSnapshot(coletadoEm: string) {
  return `${coletadoEm.slice(0, 13)}.json`;
}

export function arquivoPerfis(jogo: JogoId) {
  return join(PASTA_DADOS, "perfis", `${jogo}.json`);
}

export function lerPerfis(jogo: JogoId): PerfisDoJogo {
  return lerJson<PerfisDoJogo>(arquivoPerfis(jogo), {});
}

/**
 * Grava um snapshot no formato compacto (src/lib/formato-snapshot.ts): uma conta por linha, como
 * lista, para os diffs no git ficarem legíveis. Nick e foto vão para dados/perfis/<jogo>.json.
 */
export function gravarSnapshot(s: SnapshotColetado) {
  const pasta = pastaSnapshots(s.jogo);
  mkdirSync(pasta, { recursive: true });
  const corpo = JSON.stringify(cabecalhoCompacto(s), null, 2).replace(/\n}$/, "");
  const linhas = s.entradas.map((e) => "    " + JSON.stringify(linhaCompacta(e))).join(",\n");
  writeFileSync(join(pasta, nomeDoSnapshot(s.coletadoEm)), `${corpo},\n  "entradas": [\n${linhas}\n  ]\n}\n`);
  const perfis = atualizarPerfis(lerPerfis(s.jogo), s.entradas);
  mkdirSync(join(PASTA_DADOS, "perfis"), { recursive: true });
  const ids = Object.keys(perfis).sort();
  writeFileSync(arquivoPerfis(s.jogo), `{\n${ids.map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(perfis[id])}`).join(",\n")}\n}\n`);
}

/** Coletas do top mundial guardadas para a animação internacional (variação de posição e de rating). */
export const DIAS_HISTORICO_MUNDIAL = 31;

function textoTopoMundial(t: TopoMundialColetado) {
  const { entradas, porNivel, ...cabecalho } = t;
  const corpo = JSON.stringify(cabecalho, null, 2).replace(/\n}$/, "");
  const lista = (l: typeof entradas) => l.map((e) => "    " + JSON.stringify(e)).join(",\n");
  const nivel = porNivel?.length ? `,\n  "porNivel": [\n${lista(porNivel)}\n  ]` : "";
  return `${corpo},\n  "entradas": [\n${lista(entradas)}\n  ]${nivel}\n}\n`;
}

/** Nome do arquivo de uma coleta no histórico do top mundial ("2026-11-30T17-29.json"). */
export const arquivoHistoricoMundial = (coletadoEm: string) => `${coletadoEm.slice(0, 16).replace(":", "-")}.json`;

/**
 * Grava o top mundial do jogo em `dados/mundial/<jogo>.json` (substitui o anterior) e uma cópia em
 * `dados/mundial/historico/<jogo>/`, de onde sai a animação internacional. Cópias com mais de
 * DIAS_HISTORICO_MUNDIAL dias são apagadas.
 */
export function gravarTopoMundial(t: TopoMundialColetado) {
  const pasta = join(PASTA_DADOS, "mundial");
  mkdirSync(pasta, { recursive: true });
  const texto = textoTopoMundial(t);
  writeFileSync(join(pasta, `${t.jogo}.json`), texto);
  const hist = join(pasta, "historico", t.jogo);
  mkdirSync(hist, { recursive: true });
  writeFileSync(join(hist, arquivoHistoricoMundial(t.coletadoEm)), texto);
  const limite = arquivoHistoricoMundial(new Date(Date.parse(t.coletadoEm) - DIAS_HISTORICO_MUNDIAL * 86_400_000).toISOString());
  for (const f of readdirSync(hist)) if (f.endsWith(".json") && f < limite) rmSync(join(hist, f));
}

export function listarSnapshots(jogo: JogoId): string[] {
  const pasta = pastaSnapshots(jogo);
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta).filter((f) => f.endsWith(".json")).sort();
}

export function lerSnapshot(jogo: JogoId, arquivo: string): SnapshotColetado {
  return expandirSnapshot(JSON.parse(readFileSync(join(pastaSnapshots(jogo), arquivo), "utf8")), lerPerfis(jogo));
}

/**
 * Histórico sem indentação: uma linha por dia (o diff no git continua legível, dia a dia) e nada
 * de um número por linha. Numa projeção de 1 ano com as contas de 30/11/2026, 34,8 MB → 14,2 MB.
 */
function gravarHistorico(arquivo: string, h: Historico) {
  const dias = Object.keys(h.dias).sort().map((d) => `${JSON.stringify(d)}:${JSON.stringify(h.dias[d])}`);
  writeFileSync(arquivo, `{"jogo":${JSON.stringify(h.jogo)},"dias":{\n${dias.join(",\n")}\n}}\n`);
}

/** Um ponto por dia e por conta: [elo, posição mundial, vitórias, derrotas]. */
interface Historico {
  jogo: JogoId;
  dias: Record<string, Record<string, [number, number | null, number, number]>>;
}

/**
 * Snapshots com mais de DIAS_DE_SNAPSHOTS dias saem da pasta de snapshots e viram um ponto por dia
 * em `dados/historico/<jogo>.json` (fica o último snapshot de cada dia). Assim o repositório não incha.
 */
export function compactar(jogo: JogoId, agora = new Date()) {
  const limite = new Date(agora.getTime() - DIAS_DE_SNAPSHOTS * 86_400_000).toISOString().slice(0, 13);
  const velhos = listarSnapshots(jogo).filter((f) => f.slice(0, 13) < limite);
  if (velhos.length === 0) return 0;
  const pasta = join(PASTA_DADOS, "historico");
  mkdirSync(pasta, { recursive: true });
  const arquivo = join(pasta, `${jogo}.json`);
  const historico = lerJson<Historico>(arquivo, { jogo, dias: {} });
  for (const f of velhos) {
    const s = lerSnapshot(jogo, f);
    // Os arquivos estão em ordem, então o último de cada dia sobrescreve os anteriores.
    historico.dias[f.slice(0, 10)] = Object.fromEntries(
      s.entradas.map((e) => [e.idExterno, [e.elo, e.posicaoMundial, e.vitorias, e.derrotas]]),
    );
    rmSync(join(pastaSnapshots(jogo), f));
  }
  gravarHistorico(arquivo, historico);
  return velhos.length;
}
