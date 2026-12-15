import type { Jogo, JogoId, Periodo } from "./tipos";

export const JOGOS: Jogo[] = [
  {
    id: "wc3",
    sigla: "WC3",
    nome: "Warcraft III",
    cor: "#7346d0",
    corTexto: "#ffffff",
    modo: "Reforged · 1v1",
    fonte: "W3Champions",
    rating: "MMR",
    rotuloFaccao: "Raça",
    mostraFaccao: true,
    faccoes: ["Humano", "Orc", "Elfo Noturno", "Morto-vivo", "Aleatório"],
    mapas: ["Concealed Hill", "Echo Isles", "Terenas Stand", "Amazonia"],
  },
  {
    id: "aom",
    sigla: "AoM",
    nome: "Age of Mythology",
    cor: "#e0a21b",
    corTexto: "#1a1300",
    modo: "Retold · 1v1",
    fonte: "API da World's Edge",
    rating: "ELO",
    rotuloFaccao: "Deus",
    faccoes: ["Zeus", "Hades", "Poseidon", "Rá", "Ísis", "Set", "Odin", "Thor", "Loki", "Kronos", "Fuxi"],
    mapas: ["Mediterrâneo", "Oásis", "Anatólia", "Alfheim"],
  },
  {
    id: "aoe2",
    sigla: "AoE2",
    nome: "Age of Empires II",
    cor: "#c64a1e",
    corTexto: "#ffffff",
    modo: "Definitive Edition · 1v1",
    fonte: "API da World's Edge",
    rating: "ELO",
    rotuloFaccao: "Civilização",
    faccoes: ["Francos", "Mongóis", "Britões", "Hunos", "Bizantinos", "Aztecas", "Lituanos", "Godos", "Maias"],
    mapas: ["Arábia", "Arena", "Mar Negro", "Megarandom"],
  },
  {
    id: "aoe4",
    sigla: "AoE4",
    nome: "Age of Empires IV",
    cor: "#1f7bc2",
    corTexto: "#ffffff",
    modo: "Ranqueada 1v1",
    fonte: "aoe4world",
    rating: "ELO",
    rotuloFaccao: "Civilização",
    faccoes: [
      "Franceses", "Ingleses", "Mongóis", "Rus", "Abássidas", "Otomanos", "Chineses", "Delhi", "Sacro Império",
      "Malineses", "Bizantinos", "Japoneses", "Joana d'Arc", "Ordem do Dragão", "Legado de Zhu Xi", "Aiúbidas",
      "Templários", "Casa de Lancaster", "Vikings", "Escoceses",
    ],
    mapas: ["Arábia Seca", "Altai", "Lipany", "Montanha Hideout"],
  },
  {
    id: "sc2",
    sigla: "SC2",
    nome: "StarCraft II",
    cor: "#0b7f7a",
    corTexto: "#ffffff",
    modo: "Ladder · 1v1",
    fonte: "CBSC2",
    // A ladder da CBSC2 mostra o MMR da Battle.net de cada conta inscrita.
    rating: "MMR",
    rotuloFaccao: "Raça",
    // A raça exibida é a da conta de maior MMR do jogador (a coleta guarda só essa).
    mostraFaccao: true,
    // A CBSC2 não informa a posição mundial: a coleta estima pelo MMR no ladder mundial do SC2Pulse.
    posicaoMundialEstimada: true,
    faccoes: ["Terran", "Zerg", "Protoss", "Aleatório"],
    mapas: [],
  },
];

export const PERIODOS: { id: Periodo; rotulo: string; texto: string; curto: string; naJanela: string; horas: number }[] = [
  { id: "24h", rotulo: "24 h", texto: "nas últimas 24 horas", curto: "do dia", naJanela: "em 24 h", horas: 24 },
  { id: "48h", rotulo: "48 h", texto: "nas últimas 48 horas", curto: "de 48 horas", naJanela: "em 48 h", horas: 48 },
  { id: "7d", rotulo: "7 dias", texto: "nos últimos 7 dias", curto: "da semana", naJanela: "na semana", horas: 24 * 7 },
  { id: "30d", rotulo: "30 dias", texto: "nos últimos 30 dias", curto: "do mês", naJanela: "no mês", horas: 24 * 30 },
];

export const PERIODO_PADRAO: Periodo = "7d";

export function buscarJogo(id: string): Jogo | undefined {
  return JOGOS.find((j) => j.id === id);
}

export function ehJogoId(id: string): id is JogoId {
  return JOGOS.some((j) => j.id === id);
}

export function ehPeriodo(p: string): p is Periodo {
  return PERIODOS.some((x) => x.id === p);
}

/** "ELO" ou "MMR", conforme o jogo. */
export function rotuloRating(id: JogoId) {
  return buscarJogo(id)?.rating ?? "ELO";
}

export function infoPeriodo(p: Periodo) {
  return PERIODOS.find((x) => x.id === p)!;
}
