// Leitura completa do ranking do AoE2 (46 mil contas), uma vez por dia, fora dos horários de coleta.
// Grava só dados/cache/aoe2-br-completo.json (brasileiros abaixo do top 5.000); a coleta seguinte usa
// a lista nova. Até 11/12/2026 essa leitura rodava dentro da coleta e caía sempre no horário de 00h
// de Brasília, com ~5 min de coleta em vez de ~2 (auditoria da publicação, ciclo 07).
// Workflow: .github/workflows/aoe2-completa.yml. Uso: node --experimental-strip-types scripts/aoe2-completa.ts
import { leituraCompletaAoe2 } from "./fontes/aoe2.ts";

leituraCompletaAoe2().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
