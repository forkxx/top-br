// Linha do tempo do jogador: marcos tirados só do histórico de coletas do Top BR.
// Nada é presumido: "entrou no top 10" exige uma coleta anterior em que a conta estava fora
// do top 10; "novo recorde" vale desde o início do acompanhamento (e da temporada atual);
// troca de raça exige duas coletas seguidas com raças diferentes.

import { CONTAS, JOGADORES, faccoesDaConta, infoDoSnapshot, snapshotsDoJogo } from "./dados";
import { buscarJogo } from "./jogos";
import type { Conta, Snapshot } from "./tipos";

export type TipoMarco = "inicio" | "top15" | "top10" | "top3" | "lider" | "subiu" | "recorde" | "raca";

/** Jogador ultrapassado no ranking BR: estava à frente na coleta de comparação e ficou atrás. */
export interface Ultrapassado {
  nick: string;
  slug: string;
}

export interface Marco {
  tipo: TipoMarco;
  /** ISO da coleta em que o marco aparece. */
  em: string;
  titulo: string;
  detalhe: string;
  /** Quem a conta passou no ranking BR nesse marco, do mais bem colocado antes ao menos. */
  passou?: Ultrapassado[];
}

const contaPorId = new Map(CONTAS.map((c) => [c.id, c]));
const jogadorPorId = new Map(JOGADORES.map((j) => [j.id, j]));

/**
 * Contas que estavam à frente da conta em `antes` e ficaram atrás dela em `depois`. Só entra
 * quem aparece nas duas coletas: quem saiu do ranking não foi "passado".
 */
function ultrapassados(contaId: string, antes: Snapshot, depois: Snapshot): Ultrapassado[] {
  const a = antes.entradas.find((x) => x.contaId === contaId);
  const d = depois.entradas.find((x) => x.contaId === contaId);
  if (!a || !d) return [];
  const posDepois = new Map(depois.entradas.map((x) => [x.contaId, x.posicaoBR]));
  return antes.entradas
    .filter((x) => x.posicaoBR < a.posicaoBR && (posDepois.get(x.contaId) ?? 0) > d.posicaoBR)
    .map((x) => {
      const c = contaPorId.get(x.contaId)!;
      return { nick: c.nickNoJogo, slug: jogadorPorId.get(c.jogadorId)!.slug };
    });
}

const CORTES: { n: number; tipo: TipoMarco; titulo: string }[] = [
  { n: 1, tipo: "lider", titulo: "Chegou ao 1º lugar do Brasil" },
  { n: 3, tipo: "top3", titulo: "Entrou no top 3 do Brasil" },
  { n: 10, tipo: "top10", titulo: "Entrou no top 10 do Brasil" },
  { n: 15, tipo: "top15", titulo: "Entrou no top 15 do Brasil" },
];

const diaBR = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" });

export function linhaDoTempo(conta: Conta): { marcos: Marco[]; desde: string | null } {
  const jogo = buscarJogo(conta.jogoId)!;
  const lista = snapshotsDoJogo(conta.jogoId);
  const brutas = faccoesDaConta(conta.jogoId, conta.idExterno);
  const brutaEm = new Map(brutas.map((b) => [b.coletadoEm, b.faccao]));
  const marcos: Marco[] = [];
  if (!lista.length) return { marcos, desde: null };

  // Início do acompanhamento da conta.
  const primeira = brutas[0];
  if (primeira) {
    const s = lista.find((x) => x.coletadoEm === primeira.coletadoEm);
    const e = s?.entradas.find((x) => x.contaId === conta.id);
    const naPrimeira = primeira.coletadoEm === lista[0].coletadoEm;
    marcos.push({
      tipo: "inicio",
      em: primeira.coletadoEm,
      titulo: naPrimeira ? "Já estava no ranking na primeira coleta do Top BR" : "Apareceu no ranking do Top BR",
      detalhe: e ? `#${e.posicaoBR} do Brasil com ${e.elo} de ${jogo.rating}` : "",
    });
  }

  let temporada: string | null | undefined;
  let melhorPos = Infinity;
  let picoElo = -Infinity;
  let diaRecorde = "";
  let baseDoDia = 0;
  for (let i = 0; i < lista.length; i++) {
    const s = lista[i];
    const t = infoDoSnapshot(s.id)?.temporada ?? null;
    if (temporada !== undefined && t !== temporada) {
      // Nova temporada: o MMR recomeça, então recordes e cortes voltam a contar do zero.
      melhorPos = Infinity;
      picoElo = -Infinity;
    }
    const novaTemporada = temporada !== undefined && t !== temporada;
    temporada = t;
    const e = s.entradas.find((x) => x.contaId === conta.id);
    if (!e) continue;
    const anterior = i > 0 && !novaTemporada ? lista[i - 1] : null;
    const eAnt = anterior?.entradas.find((x) => x.contaId === conta.id);
    // Fora da coleta anterior só conta como "fora do top" se a conta não estava lá com outra raça
    // (no WC3 essas coletas ficam fora do histórico da raça atual).
    const anteriorConhecida = anterior && (eAnt || !brutaEm.has(anterior.coletadoEm));
    const posAnt = eAnt ? eAnt.posicaoBR : Infinity;

    if (anteriorConhecida) {
      const corte = CORTES.find((c) => e.posicaoBR <= c.n && posAnt > c.n && melhorPos > c.n);
      if (corte) {
        marcos.push({
          tipo: corte.tipo,
          em: s.coletadoEm,
          titulo: corte.titulo,
          detalhe: `#${e.posicaoBR}${eAnt ? `, vindo de #${eAnt.posicaoBR}` : ""} · ${e.elo} de ${jogo.rating}`,
          passou: anterior ? ultrapassados(conta.id, anterior, s) : [],
        });
      }
      if (e.elo > picoElo && picoElo > -Infinity) {
        // Um recorde por dia: o maior do dia, comparado com o recorde de antes daquele dia.
        const dia = diaBR.format(new Date(s.coletadoEm));
        if (dia === diaRecorde && marcos.at(-1)?.tipo === "recorde") marcos.pop();
        else baseDoDia = picoElo;
        marcos.push({
          tipo: "recorde",
          em: s.coletadoEm,
          titulo: `Novo recorde de ${jogo.rating}`,
          detalhe: `${e.elo}, ${e.elo - baseDoDia} acima do recorde anterior (${baseDoDia})`,
        });
        diaRecorde = dia;
      }
    }
    melhorPos = Math.min(melhorPos, e.posicaoBR);
    picoElo = Math.max(picoElo, e.elo);
  }

  // Subidas no ranking BR, uma por dia: compara a última coleta do dia com a última coleta
  // anterior ao dia (na mesma temporada) em que a conta aparecia, e lista quem ela passou.
  // No primeiro dia acompanhado, a base é a primeira coleta do dia com a conta.
  const porDia = new Map<string, Snapshot[]>();
  for (const s of lista) {
    if (!s.entradas.some((x) => x.contaId === conta.id)) continue;
    const dia = diaBR.format(new Date(s.coletadoEm));
    porDia.set(dia, [...(porDia.get(dia) ?? []), s]);
  }
  let ultimaAntes: Snapshot | null = null;
  for (const [dia, snaps] of porDia) {
    const fim = snaps[snaps.length - 1];
    const mesmaTemporada = (a: Snapshot) => (infoDoSnapshot(a.id)?.temporada ?? null) === (infoDoSnapshot(fim.id)?.temporada ?? null);
    const base = ultimaAntes && mesmaTemporada(ultimaAntes) ? ultimaAntes : snaps.find(mesmaTemporada)!;
    ultimaAntes = fim;
    if (base === fim) continue;
    const passou = ultrapassados(conta.id, base, fim);
    if (!passou.length) continue;
    // Se um marco de corte do mesmo dia já mostra exatamente essas ultrapassagens, não repete.
    const chaves = new Set(passou.map((p) => p.slug));
    const repetido = marcos.some(
      (m) => m.passou?.length && diaBR.format(new Date(m.em)) === dia && m.passou.length === chaves.size && m.passou.every((p) => chaves.has(p.slug)),
    );
    if (repetido) continue;
    const pa = base.entradas.find((x) => x.contaId === conta.id)!;
    const pd = fim.entradas.find((x) => x.contaId === conta.id)!;
    const subiu = pa.posicaoBR > pd.posicaoBR;
    marcos.push({
      tipo: "subiu",
      em: fim.coletadoEm,
      titulo: `Passou ${passou.length === 1 ? "1 jogador" : `${passou.length} jogadores`} no ranking do Brasil`,
      detalhe: subiu ? `De #${pa.posicaoBR} para #${pd.posicaoBR} no dia · ${pd.elo} de ${jogo.rating}` : `Terminou o dia em #${pd.posicaoBR} · ${pd.elo} de ${jogo.rating}`,
      passou,
    });
  }

  // Troca de raça: duas coletas seguidas da conta com raças diferentes.
  if (jogo.mostraFaccao) {
    for (let i = 1; i < brutas.length; i++) {
      const a = brutas[i - 1].faccao;
      const b = brutas[i].faccao;
      if (a && b && a !== b) {
        marcos.push({ tipo: "raca", em: brutas[i].coletadoEm, titulo: `Mudou de ${jogo.rotuloFaccao.toLowerCase()} principal`, detalhe: `${a} → ${b}` });
      }
    }
  }

  marcos.sort((x, y) => y.em.localeCompare(x.em) || ordem(x.tipo) - ordem(y.tipo));
  return { marcos, desde: lista[0].coletadoEm };
}

function ordem(t: TipoMarco) {
  return ["lider", "top3", "top10", "top15", "subiu", "recorde", "raca", "inicio"].indexOf(t);
}
