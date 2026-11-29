// Coleta os rankings e grava um snapshot por jogo em dados/snapshots/<jogo>/.
// Uso: node --experimental-strip-types scripts/coletar.ts [aoe4 aoe2 wc3 aom sc2]
// Cada jogo é coletado separadamente: se uma fonte falhar, os dados antigos dela ficam
// como estão, o erro vai para dados/estado.json e os outros jogos seguem normalmente.

import { appendFileSync } from "node:fs";
import type { JogoId } from "../src/lib/tipos.ts";
import { compactar, contasCuradas, gravarEstado, gravarSnapshot, gravarTopoMundial, lerEstado } from "./lib/armazenamento.ts";
import { aoe2 } from "./fontes/aoe2.ts";
import { aoe4 } from "./fontes/aoe4.ts";
import { aom } from "./fontes/aom.ts";
import type { Fonte } from "./fontes/tipos.ts";
import { sc2 } from "./fontes/sc2.ts";
import { wc3 } from "./fontes/wc3.ts";

const FONTES: Record<JogoId, Fonte> = { aoe4, aoe2, wc3, aom, sc2 };

async function main() {
  const pedidos = process.argv.slice(2).filter(Boolean);
  const jogos = (pedidos.length ? pedidos : Object.keys(FONTES)) as JogoId[];
  const estado = lerEstado();
  const avisar: string[] = [];

  for (const jogo of jogos) {
    const fonte = FONTES[jogo];
    if (!fonte) {
      console.error(`Jogo desconhecido: ${jogo}`);
      continue;
    }
    const agora = new Date().toISOString();
    const anterior = estado[jogo];
    console.log(`\n== ${jogo} (${fonte.nome})`);
    try {
      const { temporada, entradas, topoMundial } = await fonte.coletar(contasCuradas(jogo));
      gravarSnapshot({ jogo, modo: fonte.modo, temporada, coletadoEm: agora, fonte: fonte.nome, entradas });
      if (topoMundial?.entradas.length) {
        const top = topoMundial.entradas.map((e, i) => ({ ...e, posicaoMundial: e.posicaoMundial ?? i + 1 }));
        gravarTopoMundial({
          jogo,
          fonte: topoMundial.fonte ?? fonte.nome,
          modo: fonte.modo,
          temporada: topoMundial.temporada === undefined ? temporada : topoMundial.temporada,
          coletadoEm: agora,
          entradas: top,
        });
        const comPais = top.filter((e) => e.pais).length;
        console.log(`  top mundial: ${top.length} contas (${comPais} com país)`);
      } else {
        console.log("  top mundial: não veio nesta coleta (o arquivo anterior fica como está)");
      }
      estado[jogo] = { ultimaTentativa: agora, ultimoSucesso: agora, falhasSeguidas: 0, ultimoErro: null, entradas: entradas.length };
      const br = entradas.filter((e) => e.pais === "br").length;
      console.log(`  ok: ${entradas.length} contas (${br} com país BR), temporada ${temporada ?? "-"}`);
      const removidos = compactar(jogo);
      if (removidos) console.log(`  ${removidos} snapshots antigos compactados em dados/historico/${jogo}.json`);
    } catch (erro) {
      const mensagem = (erro as Error).message ?? String(erro);
      const falhas = (anterior?.falhasSeguidas ?? 0) + 1;
      estado[jogo] = {
        ultimaTentativa: agora,
        ultimoSucesso: anterior?.ultimoSucesso ?? null,
        falhasSeguidas: falhas,
        ultimoErro: mensagem.slice(0, 500),
        entradas: anterior?.entradas ?? 0,
      };
      console.error(`  FALHOU (${falhas}ª seguida): ${mensagem}`);
      // Avisa uma vez, na segunda falha seguida.
      if (falhas === 2) avisar.push(`${jogo}: ${mensagem.slice(0, 200)}`);
    }
  }

  gravarEstado(estado);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `falhas<<FIM\n${avisar.join("\n")}\nFIM\n`);
  }
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
