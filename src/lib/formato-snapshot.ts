// Formato compacto dos snapshots (formato 2, desde 30/11/2026).
//
// Antes, cada snapshot repetia nick e URL da foto de todas as contas, embora entre duas coletas só
// 2 a 8% das contas mudem de ELO. Agora:
// - o snapshot guarda uma linha por conta como lista: [id, elo, posição mundial, vitórias, derrotas,
//   país, facção, extras] (extras = campos raros, como outrasRacas no WC3 e liga no SC2, ou 0);
// - nick e foto ficam em dados/perfis/<jogo>.json, com o valor mais recente de cada conta (a foto
//   só é trocada quando vem uma nova; conta que some do ranking continua lá).
// Snapshots no formato antigo continuam sendo lidos normalmente.
// Usado pelos scripts de coleta e pelo site: sem imports com "@/" e sem acesso a arquivos.

import type { EntradaColetada, SnapshotColetado } from "./tipos-coleta";

/** Nick e foto de cada conta (dados/perfis/<jogo>.json). */
export type PerfisDoJogo = Record<string, [nick: string, avatar: string | null]>;

type Linha = [string, number, number | null, number, number, string | null, string | null, Record<string, unknown> | 0];

export interface SnapshotCompacto extends Omit<SnapshotColetado, "entradas"> {
  formato: 2;
  campos: string[];
  entradas: Linha[];
}

const CAMPOS = ["idExterno", "elo", "posicaoMundial", "vitorias", "derrotas", "pais", "faccao", "extras"];
const FORA_DOS_EXTRAS = new Set([...CAMPOS, "nick", "avatar"]);

export function ehCompacto(s: unknown): s is SnapshotCompacto {
  return !!s && (s as { formato?: number }).formato === 2;
}

/** Linha compacta de uma entrada (sem nick e foto, que vão para os perfis). */
export function linhaCompacta(e: EntradaColetada): Linha {
  const extras: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(e)) if (!FORA_DOS_EXTRAS.has(k) && v !== undefined) extras[k] = v;
  return [e.idExterno, e.elo, e.posicaoMundial, e.vitorias, e.derrotas, e.pais, e.faccao, Object.keys(extras).length ? extras : 0];
}

export function cabecalhoCompacto(s: SnapshotColetado): Omit<SnapshotCompacto, "entradas"> {
  const { entradas: _e, ...cab } = s;
  void _e;
  return { ...cab, formato: 2, campos: CAMPOS };
}

/** Junta os perfis novos aos antigos: nick sempre o mais recente; foto nova só quando veio uma. */
export function atualizarPerfis(perfis: PerfisDoJogo, entradas: EntradaColetada[]): PerfisDoJogo {
  for (const e of entradas) {
    const antes = perfis[e.idExterno];
    perfis[e.idExterno] = [e.nick, e.avatar ?? antes?.[1] ?? null];
  }
  return perfis;
}

/** Snapshot no formato de objetos, venha ele no formato antigo ou no compacto. */
export function expandirSnapshot(bruto: SnapshotColetado | SnapshotCompacto, perfis: PerfisDoJogo): SnapshotColetado {
  if (!ehCompacto(bruto)) return bruto;
  const { formato: _f, campos: _c, entradas, ...cab } = bruto;
  void _f;
  void _c;
  return {
    ...cab,
    entradas: entradas.map(([idExterno, elo, posicaoMundial, vitorias, derrotas, pais, faccao, extras]) => ({
      idExterno,
      nick: perfis[idExterno]?.[0] ?? idExterno,
      elo,
      posicaoMundial,
      vitorias,
      derrotas,
      pais,
      faccao,
      avatar: perfis[idExterno]?.[1] ?? null,
      ...(extras || {}),
    })),
  };
}
