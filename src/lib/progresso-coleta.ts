// Barra de progresso do estúdio: em que pé está o ciclo coleta → páginas → cartões.
//
// O que é real e o que é estimado:
// - Real: se a coleta ou a publicação estão rodando, em que job/passo estão e se falharam (API pública do
//   GitHub Actions, sem login: 60 consultas por hora por IP, CORS liberado), e quando as páginas e os
//   cartões novos entraram no ar (ultima.json e cartoes.json do próprio site, ver PilulaColeta).
// - Estimado: quanto falta dentro de cada etapa (pela duração das últimas execuções) e o horário da
//   próxima coleta (sincronizada: todos os jogos juntos no início de cada horário de coleta, pela
//   primeira chamada do agendador de 30 em 30 min).
// Funções puras: o componente BarraColeta só busca os dados e desenha.

import { inicioDoHorario, pendenteNoHorario, proximoHorario } from "./agenda-coleta";
import type { JogoId } from "./tipos";

/** O agendador de fora chama a coleta de 30 em 30 min (docs/COLETA-AGENDADA.md). */
export const CADENCIA_MIN = 30;
/** Tempo fixo de uma coleta além do download (fila, checkout, gravar, chamar a publicação), medido em 02/12/2026. */
const SOBRA_COLETA_S = 25;
/** Etapa rápida (páginas com os dados novos) até ir ao ar, medida em 02/12/2026. */
export const PAGINAS_S = 80;
/** Publicação completa (cartões novos) quando não há execução anterior para medir. */
export const CARTOES_S = 270;

export const NOME_COLETA = "Coletar rankings";
export const NOME_PAGES = "Publicar no GitHub Pages";

/** Parte de uma execução de workflow que a API devolve e a barra usa. */
export interface Execucao {
  id: number;
  name: string;
  event: string;
  status: string; // queued | in_progress | completed | waiting | requested | pending
  conclusion: string | null; // success | failure | cancelled | skipped | null
  created_at: string;
  run_started_at?: string;
  updated_at: string;
  html_url: string;
}

export interface Passo {
  name: string;
  status: string;
  conclusion: string | null;
}

export interface Job {
  name: string;
  status: string;
  conclusion: string | null;
  started_at: string | null;
  completed_at: string | null;
  steps?: Passo[];
}

export interface EstadoJogo {
  ultimoSucesso: string | null;
  duracaoS: number | null;
}

export type Etapa = "coleta" | "paginas" | "cartoes";
export const ETAPAS: { id: Etapa; rotulo: string }[] = [
  { id: "coleta", rotulo: "Coleta" },
  { id: "paginas", rotulo: "Páginas no ar" },
  { id: "cartoes", rotulo: "Cartões novos" },
];

export type Situacao = "aguardando" | "andamento" | "falhou" | "atrasado";

export interface Progresso {
  situacao: Situacao;
  /** Etapa em andamento (ou a que falhou / está atrasada). `null` = ciclo concluído. */
  etapa: Etapa | null;
  /** Etapa pulada: publicação por mudança no código, sem coleta. */
  semColeta: boolean;
  /** 0 a 1 dentro da etapa atual: sempre estimado (tempo decorrido ÷ duração típica). */
  fracao: number;
  /** Segundos que faltam na etapa atual (estimativa). */
  faltaS: number | null;
  titulo: string;
  /** Passo real informado pelo GitHub (ex.: "Baixando os rankings"), quando há. */
  passoReal: string | null;
  /** A situação veio do GitHub (true) ou só da publicação do site e de estimativas (false). */
  aoVivo: boolean;
  link: string | null;
}

const ms = (s: string | null | undefined) => (s ? new Date(s).getTime() : NaN);
const rodando = (e: { status: string }) => e.status !== "completed";

/**
 * Próxima coleta sincronizada: o início do próximo horário de coleta depois da última coleta (a do site ou a
 * que o GitHub mostra rodando/concluída) e o horário provável dela (primeira chamada do agendador a partir dali).
 */
export function proximaColeta(
  estado: Record<string, EstadoJogo>,
  jogos: JogoId[],
  agora: number,
  ancora: number | null,
  /** Início da última coleta que deu certo ou está rodando no GitHub. */
  coletaRecente: number | null = null,
): { vence: number; prevista: number } | null {
  const sucessos = jogos.map((j) => ms(estado[j]?.ultimoSucesso)).filter((t) => !Number.isNaN(t));
  if (!sucessos.length && coletaRecente === null) return null;
  const ultima = Math.max(coletaRecente ?? -Infinity, ...sucessos);
  const vence = proximoHorario(ultima);
  return { vence, prevista: proximaChamada(Math.max(vence, agora - 60_000), ancora) };
}

/** Jogos que ficaram para trás no horário atual (falharam ou ainda não vieram), fora uma coleta em andamento. */
export function jogosAtrasados(estado: Record<string, EstadoJogo>, jogos: JogoId[], agora: number, coletaRecente: number | null): JogoId[] {
  const inicio = inicioDoHorario(agora);
  const algumNoHorario = jogos.some((j) => !pendenteNoHorario(estado[j]?.ultimoSucesso, agora)) || (coletaRecente !== null && coletaRecente >= inicio);
  if (!algumNoHorario) return [];
  return jogos.filter((j) => pendenteNoHorario(estado[j]?.ultimoSucesso, agora));
}

/**
 * Primeira chamada do agendador a partir de `t`. As chamadas seguem de 30 em 30 min a partir da última
 * coleta vista no GitHub (`ancora`); sem ela, nos minutos 00 e 30 (horário observado em 01 e 02/12/2026).
 */
export function proximaChamada(t: number, ancora: number | null): number {
  const passo = CADENCIA_MIN * 60_000;
  const base = ancora ?? 0;
  return base + Math.ceil((t - base) / passo) * passo;
}

/** Jogos que uma coleta iniciada em `quando` pega (os que ainda não foram coletados naquele horário). */
export function jogosDaColeta(estado: Record<string, EstadoJogo>, jogos: JogoId[], quando: number): JogoId[] {
  return jogos.filter((j) => pendenteNoHorario(estado[j]?.ultimoSucesso, quando));
}

/** Duração estimada de uma coleta: os jogos rodam em paralelo, então vale o mais lento. */
export function duracaoColetaS(estado: Record<string, EstadoJogo>, jogos: JogoId[]): number {
  const d = jogos.map((j) => estado[j]?.duracaoS ?? 30);
  return SOBRA_COLETA_S + (d.length ? Math.max(...d) : 10);
}

function textoPassoColeta(jobs: Job[] | null): string | null {
  const passos = jobs?.[0]?.steps;
  if (!passos) return jobs?.[0]?.status === "queued" ? "Na fila do GitHub" : null;
  const atual = passos.find((p) => p.status === "in_progress") ?? passos.find((p) => p.status === "queued");
  if (!atual) return null;
  if (atual.name === "Coletar") return "Baixando os rankings";
  if (atual.name.startsWith("Gravar")) return "Gravando os dados no repositório";
  if (atual.name.startsWith("Publicar")) return "Chamando a publicação do site";
  if (atual.name.startsWith("Reconstruir")) return "Reconstruindo o histórico do AoE4";
  return "Preparando a coleta";
}

/** Na publicação, a etapa rápida (rapido + publicar-rapido) é "páginas"; o resto (cartoes + build + deploy), "cartões". */
function etapaDaPublicacao(jobs: Job[] | null): { etapa: Etapa; passo: string | null } | null {
  if (!jobs || !jobs.length) return null;
  const por = (n: string) => jobs.find((j) => j.name === n);
  const rapido = por("rapido");
  const publicarRapido = por("publicar-rapido");
  const build = por("build");
  const deploy = por("deploy");
  const paginasProntas = (!rapido || !rodando(rapido)) && (!publicarRapido || !rodando(publicarRapido));
  if (!paginasProntas) {
    return { etapa: "paginas", passo: rapido && rodando(rapido) ? "Montando as páginas com os dados novos" : "Pondo as páginas no ar" };
  }
  // Os cartões são desenhados em jobs paralelos ("cartoes (link-1)" etc.) e montados no job "build".
  const desenho = jobs.filter((j) => j.name.startsWith("cartoes"));
  if (desenho.some(rodando)) return { etapa: "cartoes", passo: "Desenhando os cartões que mudaram" };
  if (build && rodando(build)) return { etapa: "cartoes", passo: "Montando o site com os cartões novos" };
  if (deploy && rodando(deploy)) return { etapa: "cartoes", passo: "Pondo os cartões no ar" };
  return { etapa: "cartoes", passo: null };
}

/** Duração da última publicação completa que deu certo (o tempo até os cartões novos). */
export function duracaoPublicacaoS(execucoes: Execucao[]): number {
  const ok = execucoes.find((e) => e.name === NOME_PAGES && e.conclusion === "success");
  if (!ok) return CARTOES_S;
  const d = (ms(ok.updated_at) - ms(ok.run_started_at ?? ok.created_at)) / 1000;
  return d > 60 && d < 20 * 60 ? d : CARTOES_S;
}

export interface Entrada {
  agora: number;
  /** Execuções recentes dos dois workflows, mais nova primeiro. `null` = sem acesso ao GitHub agora. */
  execucoes: Execucao[] | null;
  /** Jobs da execução em andamento (a mais nova que não terminou), quando buscados. */
  jobs: Job[] | null;
  /** Horário mais recente das coletas publicadas (ultima.json) e dos cartões no ar (cartoes.json). */
  publicada: number | null;
  cartoesEmDia: boolean | null;
  estado: Record<string, EstadoJogo>;
  jogos: JogoId[];
}

function fracao(inicio: number, agora: number, duracaoS: number) {
  const dec = Math.max(0, (agora - inicio) / 1000);
  // Nunca chega a 100% por estimativa: a etapa só fecha quando o GitHub ou o site confirmam.
  return { fracao: Math.min(0.95, dec / duracaoS), faltaS: Math.max(0, Math.round(duracaoS - dec)) };
}

export function calcularProgresso(e: Entrada): Progresso {
  const base = { semColeta: false, passoReal: null, link: null, fracao: 0, faltaS: null };
  if (e.execucoes) {
    const coleta = e.execucoes.find((x) => x.name === NOME_COLETA);
    const pub = e.execucoes.find((x) => x.name === NOME_PAGES);
    const inicio = (x: Execucao) => ms(x.run_started_at ?? x.created_at);

    if (coleta && rodando(coleta)) {
      const jogos = jogosDaColeta(e.estado, e.jogos, inicio(coleta));
      return {
        ...base,
        situacao: "andamento",
        etapa: "coleta",
        ...fracao(inicio(coleta), e.agora, duracaoColetaS(e.estado, jogos)),
        titulo: "Coletando os rankings",
        passoReal: textoPassoColeta(e.jobs),
        aoVivo: true,
        link: coleta.html_url,
      };
    }
    if (pub && rodando(pub)) {
      // Publicação chamada pela coleta (workflow_dispatch logo depois dela) ou por mudança no código (push).
      const daColeta = pub.event === "workflow_dispatch" && !!coleta && inicio(pub) - ms(coleta.updated_at) < 5 * 60_000;
      const real = etapaDaPublicacao(e.jobs);
      // Sem os jobs, as páginas novas no ar (ultima.json mais nova que a coleta) também dizem a etapa.
      const paginasNoAr = daColeta && coleta && e.publicada !== null && e.publicada >= inicio(coleta) - 60_000;
      const etapa: Etapa = real?.etapa ?? (paginasNoAr ? "cartoes" : "paginas");
      const total = duracaoPublicacaoS(e.execucoes);
      const f = etapa === "paginas" ? fracao(inicio(pub), e.agora, PAGINAS_S) : fracao(inicio(pub) + PAGINAS_S * 1000, e.agora, Math.max(60, total - PAGINAS_S));
      return {
        ...base,
        situacao: "andamento",
        etapa,
        semColeta: !daColeta,
        ...f,
        titulo: etapa === "paginas" ? "Publicando as páginas" : "Gerando os cartões novos",
        passoReal: real?.passo ?? (pub.status === "queued" ? "Na fila do GitHub" : null),
        aoVivo: true,
        link: pub.html_url,
      };
    }
    // Nada rodando: a última coleta ou a última publicação (fora as canceladas por uma mais nova) falhou?
    const valida = (nome: string) => e.execucoes!.find((x) => x.name === nome && x.conclusion !== "cancelled" && x.conclusion !== "skipped");
    const falha = [valida(NOME_COLETA), valida(NOME_PAGES)].find((x) => x?.conclusion === "failure");
    if (falha) {
      const ehColeta = falha.name === NOME_COLETA;
      return {
        ...base,
        situacao: "falhou",
        etapa: ehColeta ? "coleta" : "paginas",
        titulo: ehColeta ? "A última coleta falhou" : "A última publicação falhou",
        passoReal: ehColeta ? "Os dados no ar continuam valendo; a próxima chamada tenta de novo" : "O site no ar continua com a versão anterior até uma publicação dar certo",
        aoVivo: true,
        link: falha.html_url,
      };
    }
    // Coleta com dados novos cuja publicação foi cancelada e não voltou a rodar.
    if (coleta && coleta.conclusion === "success" && e.publicada !== null && pub && pub.conclusion === "cancelled" && ms(pub.created_at) > ms(coleta.created_at) && e.publicada < inicio(coleta) - 60_000) {
      return { ...base, situacao: "atrasado", etapa: "paginas", titulo: "Coleta feita, publicação cancelada", passoReal: "A próxima publicação leva os dados novos ao ar", aoVivo: true, link: pub.html_url };
    }
    // O GitHub manda: se a última publicação válida terminou bem depois da última coleta que baixou dados,
    // os cartões novos já foram ao ar, mesmo que o cartoes.json lido pelo navegador ainda seja o anterior
    // (cópia velha em cache). Sem isto o painel ficava em "Aguardando os cartões novos" até a coleta seguinte.
    const coletaComDados = e.execucoes.find((x) => x.name === NOME_COLETA && x.conclusion === "success" && durS(x) > COLETA_COM_DADOS_S);
    const pubValida = valida(NOME_PAGES);
    if (coletaComDados && pubValida?.conclusion === "success" && inicio(pubValida) >= inicio(coletaComDados) - 60_000) {
      return { ...base, situacao: "aguardando", etapa: null, titulo: "Tudo em dia", aoVivo: true };
    }
  }
  // Sem nada rodando (ou sem acesso ao GitHub): o que o site diz.
  if (e.cartoesEmDia === false) {
    return {
      ...base,
      situacao: e.execucoes ? "atrasado" : "andamento",
      etapa: "cartoes",
      titulo: "Aguardando os cartões novos",
      passoReal: "As páginas já têm a última coleta",
      aoVivo: false,
    };
  }
  return { ...base, situacao: "aguardando", etapa: null, titulo: "Tudo em dia", aoVivo: !!e.execucoes };
}

/** "em 1 h 05 min", "em 12 min", "em 40 s". */
export function emQuanto(s: number): string {
  if (s < 60) return `${Math.max(0, Math.round(s))} s`;
  const min = Math.round(s / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
}

// ---------- Status da coleta: estados, idade dos dados, tempos das etapas e régua do dia ----------

/** Os quatro estados do status da coleta, com o mesmo ícone e a mesma cor em todo o estúdio. */
export type EstadoVisual = "em-dia" | "atualizando" | "atrasado" | "falhou" | "neutro";
export const ICONE_ESTADO: Record<EstadoVisual, string> = { "em-dia": "✓", atualizando: "↻", atrasado: "!", falhou: "✕", neutro: "…" };
export const NOME_ESTADO: Record<EstadoVisual, string> = { "em-dia": "Em dia", atualizando: "Atualizando", atrasado: "Atrasado", falhou: "Falhou", neutro: "Conferindo" };

export function estadoDaSituacao(s: Situacao): EstadoVisual {
  return s === "aguardando" ? "em-dia" : s === "andamento" ? "atualizando" : s;
}

/** "há 12 min", "há 1 h 46 min". */
export function haQuanto(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60_000));
  if (min < 1) return "agora há pouco";
  if (min < 60) return `há ${min} min`;
  return `há ${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
}

/** Idade dos dados em cores: em dia até a próxima coleta (3 h + 15 min de folga), atrasado até 6 h 15, depois falhou. */
export function estadoDaIdade(ms: number, horasEntreColetas: number): EstadoVisual {
  const h = ms / 3_600_000;
  if (h <= horasEntreColetas + 0.25) return "em-dia";
  if (h <= horasEntreColetas * 2 + 0.25) return "atrasado";
  return "falhou";
}

export interface TempoEtapa {
  /** Duração (feita), tempo até agora (em andamento) ou até a falha. `null` = sem medida. */
  s: number | null;
  /** Média recente para comparar. */
  mediaS: number | null;
  /** A média vem de execuções reais (true) ou de uma medida fixa do código (false). */
  mediaReal: boolean;
  tipo: "feita" | "andamento" | "falhou" | "futura";
}

const media = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
const durS = (e: Execucao) => Math.round((ms(e.updated_at) - ms(e.run_started_at ?? e.created_at)) / 1000);
/** Chamadas da coleta que não tinham jogo pendente terminam em uns 12 s; acima disto, baixaram dados. */
const COLETA_COM_DADOS_S = 20;

/**
 * Quanto cada etapa do ciclo atual levou e a média recente (ideia 7). O ciclo atual é a última coleta que
 * baixou dados (ou que está rodando) e a última publicação depois dela. `paginasNoAr`: `geradoEm` do
 * ultima.json, o momento em que as páginas com os dados novos foram montadas.
 */
export function temposDasEtapas(execucoes: Execucao[] | null, agora: number, paginasNoAr: number | null): Record<Etapa, TempoEtapa> | null {
  if (!execucoes) return null;
  const coletas = execucoes.filter((e) => e.name === NOME_COLETA);
  const pubs = execucoes.filter((e) => e.name === NOME_PAGES);
  const comDados = (e: Execucao) => e.conclusion === "success" && durS(e) > COLETA_COM_DADOS_S;
  const coleta = coletas.find((e) => rodando(e) || comDados(e) || e.conclusion === "failure");
  const mediaColeta = media(coletas.filter(comDados).map(durS));
  const pubsOk = pubs.filter((e) => e.conclusion === "success").map(durS).filter((d) => d > 60 && d < 20 * 60);
  const mediaPub = media(pubsOk);
  const vazio = (mediaS: number | null, mediaReal = true): TempoEtapa => ({ s: null, mediaS, mediaReal, tipo: "futura" });
  const r: Record<Etapa, TempoEtapa> = { coleta: vazio(mediaColeta), paginas: vazio(PAGINAS_S, false), cartoes: vazio(mediaPub) };
  if (!coleta) return r;
  const iniColeta = ms(coleta.run_started_at ?? coleta.created_at);
  if (rodando(coleta)) {
    r.coleta = { ...r.coleta, s: Math.round((agora - iniColeta) / 1000), tipo: "andamento" };
    return r;
  }
  r.coleta = { ...r.coleta, s: durS(coleta), tipo: coleta.conclusion === "failure" ? "falhou" : "feita" };
  if (coleta.conclusion === "failure") return r;
  // Publicações canceladas por uma mais nova não contam: vale a última que rodou até o fim ou está rodando.
  const pub = pubs.find((e) => ms(e.run_started_at ?? e.created_at) >= iniColeta - 60_000 && e.conclusion !== "cancelled" && e.conclusion !== "skipped");
  if (!pub) return r;
  const iniPub = ms(pub.run_started_at ?? pub.created_at);
  const fimPub = rodando(pub) ? null : ms(pub.updated_at);
  // As páginas desta publicação só contam se o ultima.json no ar saiu dela (entre o início e o fim dela).
  const dentro = paginasNoAr !== null && paginasNoAr >= iniPub - 30_000 && (fimPub === null || paginasNoAr <= fimPub + 60_000);
  const paginasProntas = dentro ? Math.round((paginasNoAr! - iniPub) / 1000) : null;
  if (rodando(pub)) {
    const dec = Math.round((agora - iniPub) / 1000);
    if (paginasProntas === null) r.paginas = { ...r.paginas, s: dec, tipo: "andamento" };
    else {
      r.paginas = { ...r.paginas, s: Math.max(0, paginasProntas), tipo: "feita" };
      r.cartoes = { ...r.cartoes, s: dec, tipo: "andamento" };
    }
    return r;
  }
  const d = Math.round((fimPub! - iniPub) / 1000);
  if (pub.conclusion === "failure") {
    if (paginasProntas === null) r.paginas = { ...r.paginas, s: d, tipo: "falhou" };
    else {
      r.paginas = { ...r.paginas, s: Math.max(0, paginasProntas), tipo: "feita" };
      r.cartoes = { ...r.cartoes, s: d, tipo: "falhou" };
    }
    return r;
  }
  r.paginas = { ...r.paginas, s: paginasProntas !== null && paginasProntas <= d ? Math.max(0, paginasProntas) : null, tipo: "feita" };
  r.cartoes = { ...r.cartoes, s: d, tipo: "feita" };
  return r;
}

/** Um horário de coleta na régua do dia (ideia 10). */
export interface MarcoRegua {
  inicio: number;
  /** 0 a 1 na régua. */
  x: number;
  /** Jogos coletados neste horário (só para horários que já começaram). */
  coletados: number;
  total: number;
  tipo: "completa" | "parcial" | "vazia" | "agora" | "prevista";
}

/**
 * Régua do dia: os horários de coleta de `horasAntes` atrás até `horasDepois` à frente. Cada horário que já
 * passou mostra quantos jogos têm coleta guardada nele (`historico`: horários das coletas de cada jogo).
 */
export function reguaDoDia(
  historico: Record<string, string[]>,
  jogos: JogoId[],
  agora: number,
  horasEntre: number,
  horasAntes = 18,
  horasDepois = 6,
): { inicio: number; fim: number; marcos: MarcoRegua[] } {
  const passo = horasEntre * 3_600_000;
  const inicio = agora - horasAntes * 3_600_000;
  const fim = agora + horasDepois * 3_600_000;
  const atual = inicioDoHorario(agora);
  const marcos: MarcoRegua[] = [];
  for (let t = Math.ceil(inicio / passo) * passo; t <= fim; t += passo) {
    const x = (t - inicio) / (fim - inicio);
    if (t > agora) {
      marcos.push({ inicio: t, x, coletados: 0, total: jogos.length, tipo: "prevista" });
      continue;
    }
    const coletados = jogos.filter((j) => (historico[j] ?? []).some((s) => ms(s) >= t && ms(s) < t + passo)).length;
    const tipo = coletados === jogos.length ? "completa" : t === atual && coletados === 0 ? "agora" : coletados ? "parcial" : "vazia";
    marcos.push({ inicio: t, x, coletados, total: jogos.length, tipo });
  }
  return { inicio, fim, marcos };
}
