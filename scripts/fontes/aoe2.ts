// Age of Empires II DE: ranking 1v1 Random Map (leaderboard_id 3) da API da World's Edge.
// Foto (Steam) e civilização mais usada vêm de perfis-worldsedge.ts.
import type { Fonte } from "./tipos.ts";
import { coletarWorldsEdge } from "./worldsedge.ts";

export const aoe2: Fonte = {
  jogo: "aoe2",
  nome: "API da World's Edge",
  modo: "rm_1v1",
  // 25 chamadas de 200 posições: os 5.000 primeiros do mundo.
  coletar: (curadas) => coletarWorldsEdge({ jogo: "aoe2", title: "age2", leaderboardId: 3, topo: 5000, curadas }),
};
