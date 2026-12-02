// De onde os cartões tiram dados e imagens. O desenho dos cartões (cartoes-desenho.tsx) não lê
// arquivos nem o módulo de dados: pergunta tudo aqui. No build, recursos-servidor.ts preenche com
// os snapshots e os arquivos do repositório; no navegador, o gerador de cartões de jogador
// (gerador-cartao.ts) preenche com o JSON do jogo baixado na hora. Módulo puro, sem dependências.

import type { JanelaPeriodo } from "./janela";
import type { JogoId, LinhaRanking, Periodo } from "./tipos";

export interface RecursosCartao {
  /** Ranking do jogo no período (top 100), como rankingDoJogo. */
  ranking(jogoId: JogoId, periodo: Periodo): LinhaRanking[];
  /** Pontos de ELO da conta no período, como serieDaConta. */
  serie(contaId: string, jogoId: JogoId, periodo: Periodo, max: number): number[];
  /** Janela real de comparação do período (parcial enquanto o histórico não cobre tudo), como janelaDoPeriodo. */
  janela(jogoId: JogoId, periodo: Periodo): JanelaPeriodo | null;
  /** Data da coleta mais recente do jogo. */
  dataColeta(jogoId: JogoId): Date | null;
  /** Nome da fonte dos dados, citado no rodapé (null = a fonte padrão do jogo). */
  fonte(jogoId: JogoId): string | null;
  /** Foto já conferida e embutida (data URI); null = sem foto (o cartão mostra "?" ou a raça). */
  foto(url: string | null): string | null;
  /** Ícone da raça embutido (data URI); null = desenho de reserva. */
  iconeFaccao(jogoId: JogoId, nome: string): string | null;
  /** Ícone do jogo embutido (data URI); null = cartão só com o título. */
  iconeJogo(jogoId: JogoId): string | null;
  /** Bandeira do país (código ISO de 2 letras) embutida (data URI); null = o cartão mostra a sigla. */
  bandeira(pais: string): string | null;
}

const vazio: RecursosCartao = {
  ranking: () => [],
  serie: () => [],
  janela: () => null,
  dataColeta: () => null,
  fonte: () => null,
  foto: () => null,
  iconeFaccao: () => null,
  iconeJogo: () => null,
  bandeira: () => null,
};

let atuais: RecursosCartao = vazio;

export function usarRecursos(r: Partial<RecursosCartao>) {
  atuais = { ...atuais, ...r };
}

export function recursos(): RecursosCartao {
  return atuais;
}
