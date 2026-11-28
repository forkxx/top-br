// Preenche os 30 dias anteriores à primeira coleta do AoE4 com o `rating_history` do perfil de
// cada conta no aoe4world (o rating depois de cada partida do ranqueado solo).
// Um teste com o parâmetro `time` do leaderboard devolveu só 9 de 100 contas, por isso não é usado.
// Uso (uma vez, pelo workflow de coleta com "reconstruir_aoe4" marcado):
//   node --experimental-strip-types scripts/reconstruir-aoe4.ts
// Gera um snapshot por dia nos últimos 30 dias e um a cada 6 horas nos últimos 3 dias,
// pulando horários que já têm snapshot. Só as contas da coleta mais recente entram.
// Esses snapshots ficam marcados com "reconstruido": true e sem posição mundial. Um horário só
// ganha snapshot se pelo menos 60% das contas tiverem rating nele; senão fica sem, e o site mostra
// "sem dados ainda" naquele período em vez de uma comparação incompleta.

import type { EntradaColetada } from "../src/lib/tipos-coleta.ts";
import { gravarSnapshot, lerSnapshot, listarSnapshots } from "./lib/armazenamento.ts";
import { buscarJson } from "./lib/http.ts";

const HORA = 3600_000;
const COBERTURA_MINIMA = 0.6;

interface Ponto {
  rating: number;
  wins_count: number;
  games_count: number;
}

async function historico(id: string): Promise<[number, Ponto][]> {
  const p = await buscarJson<{ modes?: { rm_solo?: { rating_history?: Record<string, Ponto> } } }>(
    `https://aoe4world.com/api/v0/players/${id}`,
  );
  return Object.entries(p.modes?.rm_solo?.rating_history ?? {})
    .map(([t, v]) => [Number(t) * 1000, v] as [number, Ponto])
    .filter(([t, v]) => Number.isFinite(t) && typeof v?.rating === "number")
    .sort((a, b) => a[0] - b[0]);
}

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

  const historicos = new Map<string, [number, Ponto][]>();
  for (const id of ids) {
    try {
      historicos.set(id, await historico(id));
    } catch (erro) {
      console.warn(`  histórico de ${id} não veio: ${(erro as Error).message}`);
    }
  }

  for (const t of [...horarios].sort((a, b) => a - b)) {
    if (existentes.some((e) => Math.abs(e - t) < 3 * HORA)) continue;
    const quando = new Date(t).toISOString();
    const entradas: EntradaColetada[] = [];
    for (const [id, pontos] of historicos) {
      const antes = pontos.filter(([ts]) => ts <= t).pop();
      const atualDaConta = porId.get(id)!;
      if (!antes) continue;
      const [, p] = antes;
      entradas.push({
        ...atualDaConta,
        elo: p.rating,
        posicaoMundial: null,
        vitorias: p.wins_count ?? 0,
        derrotas: Math.max(0, (p.games_count ?? 0) - (p.wins_count ?? 0)),
      });
    }
    const cobertura = entradas.length / ids.length;
    if (cobertura < COBERTURA_MINIMA) {
      console.log(`${quando}: só ${entradas.length} de ${ids.length} contas com rating, sem snapshot`);
      continue;
    }
    entradas.sort((a, b) => b.elo - a.elo);
    gravarSnapshot({ jogo: "aoe4", modo: atual.modo, temporada: atual.temporada, coletadoEm: quando, fonte: atual.fonte, reconstruido: true, entradas });
    console.log(`${quando}: ${entradas.length} contas`);
  }
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
