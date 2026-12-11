// Age of Empires II DE: ranking 1v1 Random Map (leaderboard_id 3) da API da World's Edge.
// Foto (Steam) e civilização mais usada vêm de perfis-worldsedge.ts.
//
// O ranking inteiro tem perto de 46 mil contas (02/12/2026), cerca de 232 chamadas de 200. Para não
// pesar na API (não oficial), a leitura completa roda uma vez por dia; nas outras coletas
// a coleta lê o top 5.000 e busca, com GetPersonalStat (50 por chamada), os brasileiros que a última
// leitura completa achou abaixo do top 5.000. Assim todos os brasileiros continuam no ranking a cada
// coleta, e quem estreia abaixo do top 5.000 entra na leitura completa seguinte.
// A lista fica em dados/cache/aoe2-br-completo.json.
//
// Desde 11/12/2026 a leitura completa não roda mais dentro de um horário de coleta: ela caía sempre
// no horário de 00h de Brasília e deixava a coleta com ~5 min em vez de ~2 (auditoria da publicação,
// ciclo 07). Agora ela roda uma vez por dia no workflow "Lista completa do AoE2" (01:40 de Brasília,
// scripts/aoe2-completa.ts) e só grava a lista; a coleta seguinte usa a lista nova. Só a coleta sem
// lista nenhuma (ou com AOE2_COMPLETA=1) faz a leitura completa dentro da coleta.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PASTA_DADOS } from "../lib/armazenamento.ts";
import type { Fonte } from "./tipos.ts";
import { coletarWorldsEdge, lerRanking } from "./worldsedge.ts";

const TOPO_NORMAL = 5000;
/** Teto da leitura completa: o laço para antes, no rankTotal da API. */
const TOPO_COMPLETO = 100_000;
const ARQ = join(PASTA_DADOS, "cache", "aoe2-br-completo.json");

interface Cache {
  em: string;
  rankTotal: number | null;
  /** Contas BR abaixo do top 5.000 na última leitura completa. */
  abaixoDoTopo: string[];
}

function lerCache(): Cache | null {
  try {
    return existsSync(ARQ) ? (JSON.parse(readFileSync(ARQ, "utf8")) as Cache) : null;
  } catch {
    return null;
  }
}

const opcoes = { jogo: "aoe2", title: "age2", leaderboardId: 3 };

export const aoe2: Fonte = {
  jogo: "aoe2",
  nome: "API da World's Edge",
  modo: "rm_1v1",
  async coletar(curadas) {
    const cache = lerCache();
    if (!cache || process.env.AOE2_COMPLETA === "1") {
      try {
        const r = await coletarWorldsEdge({ ...opcoes, topo: TOPO_COMPLETO, curadas });
        const posicao = new Map(r.entradas.map((e) => [e.idExterno, e.posicaoMundial]));
        const abaixoDoTopo = r.brasileirosAbaixoDoCorte.filter((id) => (posicao.get(id) ?? Infinity) > TOPO_NORMAL);
        mkdirSync(join(PASTA_DADOS, "cache"), { recursive: true });
        writeFileSync(ARQ, JSON.stringify({ em: new Date().toISOString(), rankTotal: r.rankTotal, abaixoDoTopo }, null, 1) + "\n");
        console.log(`  leitura completa: ${r.rankTotal} contas no ranking, ${r.entradas.length} BR (${abaixoDoTopo.length} abaixo do top ${TOPO_NORMAL})`);
        return r;
      } catch (erro) {
        console.warn(`  leitura completa do AoE2 falhou (${(erro as Error).message}); seguindo com o top ${TOPO_NORMAL}`);
      }
    }
    return coletarWorldsEdge({ ...opcoes, topo: TOPO_NORMAL, curadas, extrasBr: cache?.abaixoDoTopo ?? [] });
  },
};

/**
 * Lê o ranking inteiro do AoE2 (sem fotos nem civilizações) e grava só a lista de brasileiros abaixo
 * do top 5.000. Roda fora dos horários de coleta (scripts/aoe2-completa.ts).
 */
export async function leituraCompletaAoe2(): Promise<void> {
  const inicio = performance.now();
  const { todas, rankTotal } = await lerRanking({ title: opcoes.title, leaderboardId: opcoes.leaderboardId, topo: TOPO_COMPLETO });
  const abaixoDoTopo = todas.filter((e) => e.pais === "br" && (e.posicaoMundial ?? Infinity) > TOPO_NORMAL).map((e) => e.idExterno);
  mkdirSync(join(PASTA_DADOS, "cache"), { recursive: true });
  writeFileSync(ARQ, JSON.stringify({ em: new Date().toISOString(), rankTotal, abaixoDoTopo }, null, 1) + "\n");
  console.log(
    `Leitura completa do AoE2: ${rankTotal} contas no ranking, ${abaixoDoTopo.length} BR abaixo do top ${TOPO_NORMAL}, em ${Math.round((performance.now() - inicio) / 1000)} s`,
  );
}
