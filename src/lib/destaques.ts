// Cálculo dos destaques (maior subida, maior queda, mais ELO, novo no top).
// Módulo puro: roda no servidor e no navegador, sem depender dos dados.

import type { ComVariacao, Destaques } from "./tipos";

export function destaquesDoRanking<T extends ComVariacao>(linhas: T[]): Destaques<T> {
  const veteranos = linhas.filter((l) => !l.novo && !l.semHistorico);
  const maior = (f: (l: T) => number) => veteranos.reduce<T | null>((m, l) => (m === null || f(l) > f(m) ? l : m), null);
  const maiorAlta = maior((l) => l.variacaoPosicao);
  const maiorQueda = maior((l) => -l.variacaoPosicao);
  const maisElo = maior((l) => l.variacaoElo);
  return {
    maiorAlta: maiorAlta && maiorAlta.variacaoPosicao > 0 ? maiorAlta : null,
    maiorQueda: maiorQueda && maiorQueda.variacaoPosicao < 0 ? maiorQueda : null,
    maisElo: maisElo && maisElo.variacaoElo > 0 ? maisElo : null,
    estreante: linhas.find((l) => l.novo) ?? null,
    lider: linhas[0] ?? null,
  };
}
