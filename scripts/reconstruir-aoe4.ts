// Preenche os 30 dias anteriores à primeira coleta do AoE4, usando o parâmetro `time` do
// aoe4world, que devolve o rating de cada conta numa data passada.
// Uso (uma vez, pelo workflow de coleta com "reconstruir_aoe4" marcado):
//   node --experimental-strip-types scripts/reconstruir-aoe4.ts
// Gera um snapshot por dia nos últimos 30 dias e um a cada 6 horas nos últimos 3 dias,
// pulando horários que já têm snapshot. Só as contas da coleta mais recente entram.
// Esses snapshots ficam marcados com "reconstruido": true e sem posição mundial.

import type { EntradaColetada } from "../src/lib/tipos-coleta.ts";
import { gravarSnapshot, lerSnapshot, listarSnapshots } from "./lib/armazenamento.ts";
import { paraEntrada, porIds } from "./fontes/aoe4.ts";

const HORA = 3600_000;

async function main() {
  const arquivos = listarSnapshots("aoe4");
  if (arquivos.length === 0) throw new Error("Rode a coleta do AoE4 antes de reconstruir o histórico.");
  const atual = lerSnapshot("aoe4", arquivos[arquivos.length - 1]);
  const ids = atual.entradas.map((e) => e.idExterno);
  const porId = new Map(atual.entradas.map((e) => [e.idExterno, e]));
  const existentes = arquivos.map((f) => new Date(`${f.slice(0, 13)}:00:00Z`).getTime());

  const base = Math.floor(new Date(atual.coletadoEm).getTime() / (6 * HORA)) * 6 * HORA;
  const horarios = new Set<number>();
  for (let h = 6; h <= 72; h += 6) horarios.add(base - h * HORA);
  for (let d = 4; d <= 31; d++) horarios.add(base - d * 24 * HORA);

  for (const t of [...horarios].sort((a, b) => a - b)) {
    if (existentes.some((e) => Math.abs(e - t) < 3 * HORA)) continue;
    const quando = new Date(t).toISOString();
    const jogadores = await porIds(ids, { time: quando });
    const entradas = jogadores
      .map((p) => paraEntrada(p, porId.get(String(p.profile_id))?.faccao ?? null))
      .filter((e): e is EntradaColetada => e !== null)
      .map((e) => ({ ...e, posicaoMundial: null, avatar: porId.get(e.idExterno)?.avatar ?? e.avatar }))
      .sort((a, b) => b.elo - a.elo);
    gravarSnapshot({ jogo: "aoe4", modo: atual.modo, temporada: atual.temporada, coletadoEm: quando, fonte: atual.fonte, reconstruido: true, entradas });
    console.log(`${quando}: ${entradas.length} contas`);
  }
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
