// Age of Empires II DE: ranking 1v1 Random Map (leaderboard_id 3) da API da World's Edge.
// Foto (Steam) e civilização mais usada vêm de perfis-worldsedge.ts.
//
// O ranking inteiro tem perto de 46 mil contas (02/12/2026), cerca de 232 chamadas de 200. Para não
// pesar na API (não oficial), a leitura completa roda uma vez por dia; nas outras coletas (a cada 3 h)
// a coleta lê o top 5.000 e busca, com GetPersonalStat (50 por chamada), os brasileiros que a última
// leitura completa achou abaixo do top 5.000. Assim todos os brasileiros continuam no ranking a cada
// coleta, e quem estreia abaixo do top 5.000 entra na leitura completa seguinte.
// A lista fica em dados/cache/aoe2-br-completo.json. Se a leitura completa falhar, a coleta segue
// com a leitura normal e tenta a completa de novo na coleta seguinte.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PASTA_DADOS } from "../lib/armazenamento.ts";
import type { Fonte } from "./tipos.ts";
import { coletarWorldsEdge } from "./worldsedge.ts";

const TOPO_NORMAL = 5000;
/** Teto da leitura completa: o laço para antes, no rankTotal da API. */
const TOPO_COMPLETO = 100_000;
/** Intervalo da leitura completa (um pouco menos de 24 h, para não escorregar com os horários da coleta). */
const HORAS_ENTRE_COMPLETAS = 22;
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
    const vencida = !cache || Date.now() - Date.parse(cache.em) >= HORAS_ENTRE_COMPLETAS * 3_600_000;
    if (vencida || process.env.AOE2_COMPLETA === "1") {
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
