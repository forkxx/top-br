// Dados da animação do top 15 internacional (todas as nacionalidades), em inglês, a partir das
// coletas do top mundial guardadas em dados/mundial/historico/<jogo>/. No WC3 a ordem e o número
// são o nível da W3Champions (pontos de ranking), como na página de rankings deles, e não o MMR.
// Mesmo formato da animação do top 15 brasileiro (DadosAnimacao), para o mesmo gerador desenhar.

import "./recursos-servidor";
import { saldosAcumulados, type DadosAnimacao, type JogadorAnimacao, type QuadroAnimacao } from "./animacao";
import { bandeiraCartao } from "./bandeiras-cartao";
import { nickDoCartao } from "./cartoes-desenho";
import { urlIconeFaccao } from "./icones-faccao";
import { historicoMundial } from "./internacional";
import { JOGOS, PERIODOS, buscarJogo, infoPeriodo } from "./jogos";
import type { JogoId, Periodo } from "./tipos";
import type { EntradaColetada, TopoMundialColetado } from "./tipos-coleta";

const TOP = 15;
const MAX_QUADROS = 8;
/** Jogos que mostram a raça ao lado do nick (como na animação brasileira). */
const COM_RACA = new Set<JogoId>(["wc3", "sc2"]);

// Mesmo padrão do português ("do dia", "da semana", "do mês"): "Top 15 of the day".
const ROTULO_EN: Record<Periodo, string> = { "24h": "of the day", "48h": "of the last 48 hours", "7d": "of the week", "30d": "of the month" };
// Horários do internacional em UTC (pedido do Max).
const dataHoraPt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });

/** Nome da fonte em inglês. */
const fonteEn = (fonte: string) => fonte.replace("API da World's Edge", "World's Edge API");

/** WC3: a lista pelo nível da W3Champions; nos outros, o top mundial pelo rating da fonte. */
function listaDe(t: TopoMundialColetado, nivel: boolean): EntradaColetada[] {
  return (nivel ? (t.porNivel ?? []) : t.entradas).slice(0, TOP + 5);
}

/** O número mostrado: nível (com a fração, que vira a barra) no WC3, rating nos outros. */
function valorDe(e: EntradaColetada, nivel: boolean): number {
  return nivel ? (e.nivel ?? 0) : e.elo;
}

/** WC3: a animação internacional sai em duas versões, pelo nível da W3Champions (padrão) ou pelo MMR. */
export type MedidaWc3 = "nivel" | "mmr";

export function chaveInternacional(jogoId: JogoId, periodo: Periodo, medida: MedidaWc3 = "nivel") {
  return `intl|${jogoId}|${periodo}${jogoId === "wc3" && medida === "mmr" ? "|mmr" : ""}`;
}

export function dadosAnimacaoInternacional(jogoId: JogoId, periodo: Periodo, medida: MedidaWc3 = "nivel"): DadosAnimacao {
  const jogo = buscarJogo(jogoId)!;
  const info = infoPeriodo(periodo);
  const nivel = jogoId === "wc3" && medida === "nivel";
  const todas = historicoMundial(jogoId);
  const atualTopo = todas[todas.length - 1];
  const base: DadosAnimacao = {
    jogoId,
    periodo,
    sigla: jogo.sigla,
    nome: jogo.nome,
    cor: jogo.cor,
    rating: nivel ? "Level" : jogo.rating,
    fonte: fonteEn(atualTopo?.fonte ?? jogo.fonte),
    rotuloPeriodo: ROTULO_EN[periodo],
    indisponivel: null,
    raca: null,
    racaIconeTitulo: null,
    variacaoComprovada: true,
    avisoRaca: null,
    jogadores: [],
    quadros: [],
    idioma: "en",
    nivel,
  };
  // Só coletas da temporada atual (e, no WC3, só as que já trazem o nível).
  const daTemporada = todas.filter((t) => t.temporada === (atualTopo?.temporada ?? null) && listaDe(t, nivel).length);
  // Coletas com menos de 15 contas depois da exclusão (contas extras e hackers saem da lista) deixariam
  // linhas vazias no fim: até 01/12/2026 a coleta guardava só as 15 primeiras do mundo, e no AoM duas
  // contas extras do Mosca caíam fora, sobrando 13. Com duas ou mais coletas completas, só elas entram.
  const completas = daTemporada.filter((t) => listaDe(t, nivel).length >= TOP);
  const lista = completas.length >= 2 ? completas : daTemporada;
  if (!lista.length) {
    return {
      ...base,
      indisponivel: nivel
        ? "O nível da W3Champions ainda não foi coletado: a coleta do WC3 passou a gravá-lo em 30/11/2026 e a animação aparece depois da próxima coleta do WC3."
        : `Ainda não há coletas do top mundial de ${jogo.nome}.`,
    };
  }
  const atual = lista[lista.length - 1];
  const alvo = Date.parse(atual.coletadoEm) - info.horas * 3600_000;
  // Início: a coleta mais perto do início do período (como na animação brasileira).
  let inicio = lista[0];
  for (const t of lista) if (Math.abs(Date.parse(t.coletadoEm) - alvo) < Math.abs(Date.parse(inicio.coletadoEm) - alvo)) inicio = t;
  const folga = Math.min(12, info.horas / 4) * 3600_000;
  const cobreTudo = Date.parse(inicio.coletadoEm) - alvo <= folga;
  const janela = lista.slice(lista.indexOf(inicio));
  const n = Math.min(MAX_QUADROS, janela.length);
  const escolhidos = Array.from({ length: n }, (_, i) => janela[Math.round((i * (janela.length - 1)) / Math.max(1, n - 1))]).filter(
    (s, i, arr) => arr.indexOf(s) === i,
  );
  const posicoesDe = (t: TopoMundialColetado) => new Map(listaDe(t, nivel).map((e, i) => [e.idExterno, [i + 1, valorDe(e, nivel)] as [number, number]]));
  const posicoes = escolhidos.map(posicoesDe);
  const ids = new Set<string>();
  for (const m of posicoes) for (const [id, [pos]] of m) if (pos <= TOP) ids.add(id);
  const pos = escolhidos.map((_, i) => {
    const p: Record<string, [number, number]> = {};
    for (const [id, v] of posicoes[i]) if (ids.has(id)) p[id] = v;
    return p;
  });
  // VAR.: saldo desde a coleta anterior ao primeiro quadro (na lista completa), mantido até o fim do vídeo.
  const saldos = saldosAcumulados(
    pos,
    escolhidos.map((t) => {
      const iAnterior = lista.indexOf(t) - 1;
      return iAnterior >= 0 ? posicoesDe(lista[iAnterior]) : null;
    }),
    nivel ? (v) => Math.round(v * 100) / 100 : undefined,
  );
  const quadros = escolhidos.map((t, i): QuadroAnimacao => ({ em: t.coletadoEm, pos: pos[i], delta: saldos[i] }));
  // Dados de cada jogador: os da coleta mais recente em que ele aparece.
  const ultimaEntrada = new Map<string, EntradaColetada>();
  for (const t of escolhidos) for (const e of listaDe(t, nivel)) if (ids.has(e.idExterno)) ultimaEntrada.set(e.idExterno, e);
  const jogadores: JogadorAnimacao[] = [...ids].map((id) => {
    const e = ultimaEntrada.get(id)!;
    let nick = nickDoCartao(e.nick);
    // Nick todo em letras que as fontes não desenham (coreano, chinês): "Player", como no cartão internacional.
    if (nick === "Jogador" && e.nick !== "Jogador") nick = "Player";
    return {
      id,
      nick,
      fotoUrl: e.avatar,
      racaIcone: COM_RACA.has(jogoId) && e.faccao ? urlIconeFaccao(jogoId, e.faccao) : null,
      racaNoAvatar: jogoId === "sc2",
      pais: e.pais,
      bandeira: e.pais ? bandeiraCartao(e.pais) : null,
    };
  });
  // Quem não está na primeira coleta, quando ela tem menos contas que a fonte guarda hoje (a lista
  // acabava antes), pode já estar no top 15 naquela hora: sem posição conhecida, RANK fica em traço.
  const q0 = listaDe(escolhidos[0], nivel);
  const semPosicaoInicial = q0.length < TOP ? [...ids].filter((id) => !q0.some((e) => e.idExterno === id)) : [];
  return {
    ...base,
    ...(semPosicaoInicial.length ? { semPosicaoInicial } : {}),
    // O título é sempre "of the day" / "of the week" / "of the month", como no português, mesmo antes de o
    // histórico cobrir o período inteiro: a data da primeira coleta continua na capa e o aviso abaixo explica.
    rotuloPeriodo: ROTULO_EN[periodo],
    avisoRaca:
      escolhidos.length < 2
        ? "Só há uma coleta do top mundial até agora: a animação mostra a lista atual, sem variação."
        : cobreTudo
          ? null
          : `O histórico do top mundial começou em ${dataHoraPt.format(new Date(lista[0].coletadoEm)).replace(",", " às")} UTC, então a animação cobre desde lá, e não o período inteiro (${info.rotulo}).`,
    jogadores,
    quadros,
  };
}

/** Todas as combinações de jogo e período da animação internacional. */
export function todasAnimacoesInternacionais(): Record<string, DadosAnimacao> {
  const saida: Record<string, DadosAnimacao> = {};
  for (const j of JOGOS)
    for (const p of PERIODOS) {
      saida[chaveInternacional(j.id, p.id)] = dadosAnimacaoInternacional(j.id, p.id);
      if (j.id === "wc3") saida[chaveInternacional(j.id, p.id, "mmr")] = dadosAnimacaoInternacional(j.id, p.id, "mmr");
    }
  return saida;
}
