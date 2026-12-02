// Coleta os rankings e grava um snapshot por jogo em dados/snapshots/<jogo>/.
// Uso: node --experimental-strip-types scripts/coletar.ts [--agendada] [aoe4 aoe2 wc3 aom sc2]
// Cada jogo é coletado separadamente e os jogos rodam em paralelo (cada fonte é um servidor
// diferente; dentro de cada jogo as chamadas continuam uma por vez, com as mesmas pausas).
// Se uma fonte falhar, os dados antigos dela ficam como estão, o erro vai para dados/estado.json
// e os outros jogos seguem normalmente.
// --agendada: coleta sincronizada (src/lib/agenda-coleta.ts). A primeira chamada de cada horário
// de coleta pega todos os jogos juntos; as chamadas seguintes do mesmo horário só tentam de novo
// o jogo que falhou, e não coletam nada quando todos já estão em dia. Se o GitHub atrasar ou
// pular uma chamada, a seguinte cobre.
// Todos os jogos da mesma execução gravam o mesmo horário de coleta (coletadoEm).

import { appendFileSync } from "node:fs";
import { pendenteNoHorario } from "../src/lib/agenda-coleta.ts";
import type { JogoId } from "../src/lib/tipos.ts";
import type { EstadoColeta } from "../src/lib/tipos-coleta.ts";
import { compactar, contasCuradas, gravarEstado, gravarSnapshot, gravarTopoMundial, lerEstado } from "./lib/armazenamento.ts";
import { contextoColeta, novasMedidas, type MedidasRede } from "./lib/http.ts";
import { aoe2 } from "./fontes/aoe2.ts";
import { aoe4 } from "./fontes/aoe4.ts";
import { aom } from "./fontes/aom.ts";
import type { Fonte } from "./fontes/tipos.ts";
import { sc2 } from "./fontes/sc2.ts";
import { wc3 } from "./fontes/wc3.ts";

const FONTES: Record<JogoId, Fonte> = { aoe4, aoe2, wc3, aom, sc2 };

// Os jogos rodam juntos: cada linha do log ganha o jogo na frente e as linhas de um jogo saem
// juntas quando ele termina, para o log continuar legível.
const logs = new Map<string, string[]>();
const original = { log: console.log, warn: console.warn, error: console.error };
for (const nivel of ["log", "warn", "error"] as const) {
  console[nivel] = (...args: unknown[]) => {
    const jogo = contextoColeta.getStore()?.jogo;
    if (!jogo) return original[nivel](...args);
    const texto = args.map((a) => (typeof a === "string" ? a : a instanceof Error ? a.message : JSON.stringify(a))).join(" ");
    logs.get(jogo)!.push((nivel === "log" ? "" : nivel === "warn" ? "AVISO " : "ERRO ") + texto);
  };
}

/** Jogos que ainda não foram coletados no horário de coleta atual. */
function vencidos(jogos: JogoId[], estado: EstadoColeta, agora = Date.now()) {
  return jogos.filter((j) => pendenteNoHorario(estado[j]?.ultimoSucesso, agora));
}

async function coletarJogo(jogo: JogoId, estado: EstadoColeta, avisar: string[], agora: string) {
  const fonte = FONTES[jogo];
  const inicio = performance.now();
  const anterior = estado[jogo];
  const medidas: MedidasRede = novasMedidas();
  logs.set(jogo, [`== ${jogo} (${fonte.nome})`]);
  await contextoColeta.run({ jogo, medidas }, async () => {
    const fim = () => ({
      duracaoS: Math.round((performance.now() - inicio) / 100) / 10,
      ...medidas,
      kbBaixados: Math.round(medidas.kbBaixados),
    });
    try {
      const { temporada, entradas, topoMundial, totalBr } = await fonte.coletar(contasCuradas(jogo));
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
          ...(topoMundial.porNivel?.length ? { porNivel: topoMundial.porNivel.map((e, i) => ({ ...e, posicaoMundial: i + 1 })) } : {}),
        });
        const comPais = top.filter((e) => e.pais).length;
        console.log(`  top mundial: ${top.length} contas (${comPais} com país)`);
      } else {
        console.log("  top mundial: não veio nesta coleta (o arquivo anterior fica como está)");
      }
      const m = fim();
      estado[jogo] = { ultimaTentativa: agora, ultimoSucesso: agora, falhasSeguidas: 0, ultimoErro: null, entradas: entradas.length, ...(typeof totalBr === "number" ? { totalBr } : {}), ...m };
      const br = entradas.filter((e) => e.pais === "br").length;
      console.log(`  ok: ${entradas.length} contas (${br} com país BR), temporada ${temporada ?? "-"}`);
      console.log(`  ${m.duracaoS} s · ${m.chamadas} chamadas · ${m.novasTentativas} novas tentativas · ${m.http429}× 429 · ${m.naoMudou304}× 304 · ${m.kbBaixados} KB`);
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
        ...(anterior?.totalBr !== undefined ? { totalBr: anterior.totalBr } : {}),
        ...fim(),
      };
      console.error(`  FALHOU (${falhas}ª seguida): ${mensagem}`);
      // Avisa uma vez, na segunda falha seguida.
      if (falhas === 2) avisar.push(`${jogo}: ${mensagem.slice(0, 200)}`);
    }
  });
  original.log(logs.get(jogo)!.join("\n") + "\n");
}

async function main() {
  const args = process.argv.slice(2).filter(Boolean);
  const agendada = args.includes("--agendada");
  const pedidos = args.filter((a) => !a.startsWith("--"));
  const desconhecidos = pedidos.filter((j) => !(j in FONTES));
  for (const j of desconhecidos) console.error(`Jogo desconhecido: ${j}`);
  let jogos = (pedidos.length ? pedidos.filter((j) => j in FONTES) : Object.keys(FONTES)) as JogoId[];
  const estado = lerEstado();
  if (agendada) {
    const fora = jogos;
    jogos = vencidos(jogos, estado);
    const pulados = fora.filter((j) => !jogos.includes(j));
    if (pulados.length) console.log(`Já coletados neste horário: ${pulados.join(", ")}`);
  }
  if (jogos.length === 0) {
    console.log("Nenhum jogo para coletar agora.");
    return;
  }
  const avisar: string[] = [];
  const inicio = performance.now();
  // Um só horário para todos os jogos desta execução.
  const agora = new Date().toISOString();
  await Promise.all(jogos.map((j) => coletarJogo(j, estado, avisar, agora)));
  console.log(`Coleta de ${jogos.join(", ")} em ${Math.round((performance.now() - inicio) / 100) / 10} s`);

  gravarEstado(estado);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `falhas<<FIM\n${avisar.join("\n")}\nFIM\n`);
  }
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
