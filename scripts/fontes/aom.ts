// Age of Mythology Retold. O jogo roda na plataforma da World's Edge, mas o endereço e o
// título da API não são documentados. A coleta tenta as combinações abaixo, em ordem, e usa a
// primeira que responder (em 28/11/2026, a primeira respondeu). O leaderboard 1 é a Supremacia 1v1 (mesma numeração do aomstats.io).
// A coleta lê o ranking inteiro (6.792 contas em 02/12/2026, 34 chamadas de 200; o laço para no
// rankTotal da API). O limite de 20.000 só evita uma coleta sem fim se a API mudar.
// Se nenhuma funcionar, o erro vai para dados/estado.json e o site mostra "sem dados ainda".

import { BASE_AOE, coletarWorldsEdge } from "./worldsedge.ts";
import type { Fonte } from "./tipos.ts";

const TENTATIVAS = [
  { base: "https://athens-live-api.worldsedgelink.com/community/leaderboard", title: "athens" },
  { base: BASE_AOE, title: "athens" },
  { base: BASE_AOE, title: "aom" },
];

export const aom: Fonte = {
  jogo: "aom",
  nome: "API da World's Edge",
  modo: "supremacia_1v1",
  async coletar(curadas) {
    const erros: string[] = [];
    for (const t of TENTATIVAS) {
      try {
        const r = await coletarWorldsEdge({ ...t, jogo: "aom", leaderboardId: 1, topo: 20000, curadas });
        console.log(`  AoM respondeu em ${t.base} (title=${t.title})`);
        return r;
      } catch (erro) {
        erros.push(`${t.base} title=${t.title}: ${(erro as Error).message}`);
      }
    }
    throw new Error(`nenhum endereço da API do AoM respondeu:\n${erros.join("\n")}`);
  },
};
