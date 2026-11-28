// Age of Mythology Retold: tentativa pela mesma API da World's Edge.
// O título "athens" e o leaderboard 1 (Supremacia 1v1) seguem o que a comunidade usa
// (o aomstats.io numera os rankings assim). Se a chamada falhar, a coleta registra o erro
// em dados/estado.json e o site mostra o AoM como "sem dados ainda".
import type { Fonte } from "./tipos.ts";
import { coletarWorldsEdge } from "./worldsedge.ts";

export const aom: Fonte = {
  jogo: "aom",
  nome: "API da World's Edge",
  modo: "supremacia_1v1",
  coletar: (curadas) => coletarWorldsEdge({ title: "athens", leaderboardId: 1, topo: 3000, curadas }),
};
