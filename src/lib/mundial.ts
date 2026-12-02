// Brasil no ranking mundial: os brasileiros pela posição mundial que a própria fonte informa
// (ou que a coleta calcula, no WC3, ou estima pelo MMR no SC2Pulse, no SC2). Jogo sem posição mundial nos dados fica de fora, com aviso.

import { infoDoSnapshot } from "./dados";
import { JOGOS } from "./jogos";
import type { JanelaPeriodo } from "./janela";
import { janelaDoPeriodo, rankingVisivel, snapshotAtual, snapshotInicioPeriodo, temHistorico } from "./ranking";
import type { JogoId, LinhaVisivel } from "./tipos";

/** Faixas do ranking mundial contadas no resumo de cada jogo. */
export const FAIXAS_MUNDIAIS = [10, 100, 500, 1000] as const;

export interface LinhaMundial {
  linha: LinhaVisivel;
  mundial: number;
  /** Posição mundial 7 dias antes − agora (positivo = subiu); null sem histórico de 7 dias. */
  variacao7d: number | null;
}

export interface MundialDoJogo {
  jogoId: JogoId;
  /** false quando a fonte do jogo não informa a posição mundial. */
  temPosicao: boolean;
  /** Como a posição mundial é obtida, para o rodapé de cada jogo. */
  nota: string;
  linhas: LinhaMundial[];
  /** Quantos brasileiros em cada faixa (top 10, 100, 500, 1000). */
  faixas: { ate: number; total: number }[];
  coletadoEm: string | null;
  /** Janela real da variação de "7 dias" (parcial enquanto o histórico não cobre a semana). */
  janela: JanelaPeriodo | null;
}

const NOTAS: Record<JogoId, string> = {
  wc3: "Posição calculada pela coleta, pelo MMR, entre todas as contas do ladder 1v1 do W3Champions lidas nos gateways Europa e América.",
  aom: "Posição no ranking 1v1 mundial da API da World's Edge.",
  aoe2: "Posição no ranking 1v1 Random Map mundial da API da World's Edge.",
  aoe4: "Posição no ranking 1v1 ranqueado mundial do aoe4world.",
  sc2: "Posição estimada: a ladder da CBSC2 não informa a posição mundial, então a coleta procura o MMR de cada conta no ladder 1v1 mundial do SC2Pulse (Américas, Europa, Coreia e China) e usa a posição desse MMR. O SC2Pulse conta cada raça de cada conta como uma entrada, então por jogador a posição seria de 5% a 15% melhor. Só entra quem jogou a temporada atual.",
};

export function mundialDoJogo(jogoId: JogoId, max = 25): MundialDoJogo {
  const atual = snapshotAtual(jogoId);
  const linhas = rankingVisivel(jogoId, "7d");
  const comPosicao = linhas.filter((l): l is LinhaVisivel & { mundial: number } => typeof l.mundial === "number" && l.mundial > 0);
  // Variação mundial na semana, só com histórico de 7 dias da mesma temporada.
  const inicio = temHistorico(jogoId, "7d") ? snapshotInicioPeriodo(jogoId, "7d") : undefined;
  const mesmaTemporada = inicio && atual && infoDoSnapshot(inicio.id)?.temporada === infoDoSnapshot(atual.id)?.temporada;
  const antes = new Map((mesmaTemporada ? inicio.entradas : []).map((e) => [e.contaId, e.posicaoMundial]));
  const ordenadas = comPosicao
    .slice()
    .sort((a, b) => a.mundial - b.mundial)
    .map((l): LinhaMundial => {
      const velha = antes.get(l.id);
      return { linha: l, mundial: l.mundial, variacao7d: typeof velha === "number" && velha > 0 ? velha - l.mundial : null };
    });
  const todas = atual?.entradas.map((e) => e.posicaoMundial).filter((n): n is number => typeof n === "number" && n > 0) ?? [];
  return {
    jogoId,
    temPosicao: todas.length > 0,
    nota: NOTAS[jogoId],
    linhas: ordenadas.slice(0, max),
    faixas: FAIXAS_MUNDIAIS.map((ate) => ({ ate, total: todas.filter((n) => n <= ate).length })),
    coletadoEm: atual?.coletadoEm ?? null,
    janela: janelaDoPeriodo(jogoId, "7d"),
  };
}

export function mundialGeral(): MundialDoJogo[] {
  return JOGOS.map((j) => mundialDoJogo(j.id));
}
