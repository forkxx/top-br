import type { JogoId } from "../../src/lib/tipos.ts";
import type { EntradaColetada } from "../../src/lib/tipos-coleta.ts";

export interface ResultadoFonte {
  temporada: string | null;
  entradas: EntradaColetada[];
}

export interface Fonte {
  jogo: JogoId;
  /** Nome da fonte, como aparece no crédito do site. */
  nome: string;
  modo: string;
  /** `curadas`: contas da lista curada desse jogo, buscadas mesmo sem bandeira BR. */
  coletar(curadas: string[]): Promise<ResultadoFonte>;
}

export function nomeLegivel(chave: string) {
  return chave.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}
