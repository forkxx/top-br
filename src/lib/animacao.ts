// Dados da animação do ranking (gerador de GIF do Estúdio): as posições do top 15 em algumas
// coletas do período, do início da janela até agora. O navegador desenha e grava o GIF;
// nada é pré-gerado no build.

import { CONTAS, JOGADORES, fonteDoJogo, snapshotsDoJogo } from "./dados";
import { faccaoVisivel } from "./faccoes";
import { urlIconeFaccao } from "./icones-faccao";
import { JOGOS, PERIODOS, buscarJogo, infoPeriodo } from "./jogos";
import { snapshotAtual, snapshotInicioPeriodo, temHistorico } from "./ranking";
import type { JogoId, Periodo } from "./tipos";

export const TOP_ANIMACAO = 15;
/** No máximo tantos quadros-chave (coletas) por animação, para ela durar uns 10 segundos. */
const MAX_QUADROS = 8;

export interface JogadorAnimacao {
  id: string;
  nick: string;
  /** URL original da foto (chave do <jogo>-fotos.json, onde ela vem embutida); null = sem foto. */
  fotoUrl: string | null;
  /** Ícone da raça (WC3 e SC2, os jogos que mostram facção); null nos outros ou sem ícone. */
  racaIcone: string | null;
  /** SC2: sem foto, a raça entra no lugar do "?" (como nos cartões); senão vai ao lado do nick. */
  racaNoAvatar: boolean;
}

export interface QuadroAnimacao {
  em: string;
  /** Posição BR e rating de cada jogador da animação nessa coleta; ausente = fora do ranking coletado. */
  pos: Record<string, [number, number]>;
}

export interface DadosAnimacao {
  jogoId: JogoId;
  periodo: Periodo;
  sigla: string;
  nome: string;
  cor: string;
  rating: string;
  fonte: string;
  rotuloPeriodo: string;
  /** null quando dá para animar; senão, o motivo (mostrado no estúdio). */
  indisponivel: string | null;
  jogadores: JogadorAnimacao[];
  quadros: QuadroAnimacao[];
}

const contaPorId = new Map(CONTAS.map((c) => [c.id, c]));
const fotoPorJogador = new Map(JOGADORES.map((j) => [j.id, j.fotoUrl ?? null]));

function jogadorAnimacao(jogoId: JogoId, id: string): JogadorAnimacao {
  const c = contaPorId.get(id);
  const raca = c ? faccaoVisivel(jogoId, c.faccaoPrincipal) : "";
  return {
    id,
    nick: c?.nickNoJogo ?? id,
    fotoUrl: c ? (fotoPorJogador.get(c.jogadorId) ?? null) : null,
    racaIcone: raca ? urlIconeFaccao(jogoId, raca) : null,
    racaNoAvatar: jogoId === "sc2",
  };
}

export function dadosAnimacao(jogoId: JogoId, periodo: Periodo): DadosAnimacao {
  const jogo = buscarJogo(jogoId)!;
  const info = infoPeriodo(periodo);
  const base: DadosAnimacao = {
    jogoId,
    periodo,
    sigla: jogo.sigla,
    nome: jogo.nome,
    cor: jogo.cor,
    rating: jogo.rating,
    fonte: fonteDoJogo(jogoId) ?? jogo.fonte,
    rotuloPeriodo: info.curto,
    indisponivel: null,
    jogadores: [],
    quadros: [],
  };
  const atual = snapshotAtual(jogoId);
  if (!atual) return { ...base, indisponivel: `Ainda não há dados de ${jogo.nome}.` };
  if (!temHistorico(jogoId, periodo)) {
    const primeira = snapshotsDoJogo(jogoId)[0];
    return {
      ...base,
      indisponivel: `O histórico de ${jogo.nome} ainda não cobre ${info.texto} (a primeira coleta foi em ${new Date(primeira.coletadoEm).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}). A animação fica disponível quando houver coletas desde o início do período.`,
    };
  }
  const lista = snapshotsDoJogo(jogoId);
  const inicio = snapshotInicioPeriodo(jogoId, periodo)!;
  const janela = lista.slice(lista.indexOf(inicio));
  const n = Math.min(MAX_QUADROS, janela.length);
  const escolhidos = Array.from({ length: n }, (_, i) => janela[Math.round((i * (janela.length - 1)) / Math.max(1, n - 1))]).filter(
    (s, i, arr) => arr.indexOf(s) === i,
  );
  const ids = new Set<string>();
  for (const s of escolhidos) for (const e of s.entradas.slice(0, TOP_ANIMACAO)) ids.add(e.contaId);
  const quadros = escolhidos.map((s): QuadroAnimacao => {
    const pos: Record<string, [number, number]> = {};
    for (const e of s.entradas) if (ids.has(e.contaId)) pos[e.contaId] = [e.posicaoBR, e.elo];
    return { em: s.coletadoEm, pos };
  });
  return { ...base, jogadores: [...ids].map((id) => jogadorAnimacao(jogoId, id)), quadros };
}

/** Todas as combinações de jogo e período, para o estúdio trocar sem recarregar. */
export function todasAnimacoes(): Record<string, DadosAnimacao> {
  const saida: Record<string, DadosAnimacao> = {};
  for (const j of JOGOS) for (const p of PERIODOS) saida[`${j.id}|${p.id}`] = dadosAnimacao(j.id, p.id);
  return saida;
}
