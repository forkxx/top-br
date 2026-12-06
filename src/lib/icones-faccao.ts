// Ícones das raças do Warcraft III e do StarCraft II (imagens enviadas pelo Max) e brasões das
// civilizações do AoE2 e do AoE4 (arquivos aoe2-*.png e aoe4-*.png), em public/icones/racas
// (cerca de 100 px, fundo transparente), usados no site e nos cartões. O AoM ainda não tem imagem
// dos deuses: a carta mantém o nome do deus.
// Os desenhos em 16×16 abaixo ficam de reserva, caso a imagem não carregue (ou a raça não tenha imagem,
// como o Aleatório do SC2, que usa o dado).

import type { JogoId } from "./tipos";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Nome do arquivo de cada raça em public/icones/racas, por jogo (o "Aleatório" do WC3 não vale para o SC2). */
const ARQUIVOS_FACCAO: Partial<Record<JogoId, Record<string, string>>> = {
  wc3: {
    Humano: "humano",
    Orc: "orc",
    "Elfo Noturno": "elfo-noturno",
    "Morto-vivo": "morto-vivo",
    Aleatório: "aleatorio",
  },
  sc2: {
    Terran: "terran",
    Protoss: "protoss",
    Zerg: "zerg",
  },
  // Brasões das civilizações do AoE2 (img/Civs do projeto aberto SiegeEngineers/aoe2techtree).
  aoe2: {
    "Armênios": "aoe2-armenians",
    Astecas: "aoe2-aztecs",
    Bengalis: "aoe2-bengalis",
    Berberes: "aoe2-berbers",
    "Boêmios": "aoe2-bohemians",
    "Britões": "aoe2-britons",
    "Búlgaros": "aoe2-bulgarians",
    Borgonheses: "aoe2-burgundians",
    Birmaneses: "aoe2-burmese",
    Bizantinos: "aoe2-byzantines",
    Celtas: "aoe2-celts",
    Chineses: "aoe2-chinese",
    Cumanos: "aoe2-cumans",
    Dinamarqueses: "aoe2-danes",
    "Drávidas": "aoe2-dravidians",
    "Etíopes": "aoe2-ethiopians",
    Francos: "aoe2-franks",
    Georgianos: "aoe2-georgians",
    Godos: "aoe2-goths",
    Gurjaras: "aoe2-gurjaras",
    Hindustanis: "aoe2-hindustanis",
    Hunos: "aoe2-huns",
    Incas: "aoe2-incas",
    Italianos: "aoe2-italians",
    Japoneses: "aoe2-japanese",
    Jurchens: "aoe2-jurchens",
    Khitans: "aoe2-khitans",
    Khmer: "aoe2-khmer",
    Coreanos: "aoe2-koreans",
    Lituanos: "aoe2-lithuanians",
    Magiares: "aoe2-magyars",
    Malaios: "aoe2-malay",
    Malineses: "aoe2-malians",
    Mapuches: "aoe2-mapuche",
    Maias: "aoe2-mayans",
    "Mongóis": "aoe2-mongols",
    "Muíscas": "aoe2-muisca",
    Persas: "aoe2-persians",
    Poloneses: "aoe2-poles",
    Portugueses: "aoe2-portuguese",
    Romanos: "aoe2-romans",
    Sarracenos: "aoe2-saracens",
    "Saxões": "aoe2-saxons",
    Shu: "aoe2-shu",
    Sicilianos: "aoe2-sicilians",
    Eslavos: "aoe2-slavs",
    "Espanhóis": "aoe2-spanish",
    "Tártaros": "aoe2-tatars",
    "Teutônicos": "aoe2-teutons",
    Tupis: "aoe2-tupi",
    Turcos: "aoe2-turks",
    Varangianos: "aoe2-varangians",
    Vietnamitas: "aoe2-vietnamese",
    Vikings: "aoe2-vikings",
    Wei: "aoe2-wei",
    Wu: "aoe2-wu",
    "Aquemênidas": "aoe2-achaemenids",
    Atenienses: "aoe2-athenians",
    Espartanos: "aoe2-spartans",
    "Macedônios": "aoe2-macedonians",
    "Trácios": "aoe2-thracians",
    Puru: "aoe2-puru",
  },
  // Bandeiras das civilizações do AoE4 (assets/flags do projeto aberto aoe4world/explorer), centralizadas num quadrado.
  aoe4: {
    Ingleses: "aoe4-english",
    Franceses: "aoe4-french",
    "Sacro Império": "aoe4-hre",
    Rus: "aoe4-rus",
    "Mongóis": "aoe4-mongols",
    Chineses: "aoe4-chinese",
    Delhi: "aoe4-delhi",
    "Abássidas": "aoe4-abbasid",
    Otomanos: "aoe4-ottomans",
    Malineses: "aoe4-malians",
    Bizantinos: "aoe4-byzantines",
    Japoneses: "aoe4-japanese",
    "Joana d'Arc": "aoe4-jeannedarc",
    "Ordem do Dragão": "aoe4-orderofthedragon",
    "Legado de Zhu Xi": "aoe4-zhuxi",
    "Aiúbidas": "aoe4-ayyubids",
    "Templários": "aoe4-templar",
    "Casa de Lancaster": "aoe4-lancaster",
    "Horda Dourada": "aoe4-goldenhorde",
    "Dinastia Macedônica": "aoe4-macedonian",
    "Daimyo Sengoku": "aoe4-sengoku",
    "Dinastia Tughlaq": "aoe4-tughlaq",
    Vikings: "aoe4-vikings",
    Escoceses: "aoe4-scots",
    "Jin Dynasty": "aoe4-jindynasty",
  },
};

/** Nome do arquivo (sem extensão) da raça no jogo; null se não houver imagem. */
export function arquivoFaccao(jogoId: JogoId, nome: string): string | null {
  return ARQUIVOS_FACCAO[jogoId]?.[nome] ?? null;
}

/** URL da imagem da raça, já com o basePath do GitHub Pages; null se a raça não tiver imagem. */
export function urlIconeFaccao(jogoId: JogoId, nome: string): string | null {
  const arq = arquivoFaccao(jogoId, nome);
  return arq ? `${BASE}/icones/racas/${arq}.png` : null;
}

const circulo = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export const ICONES_FACCAO: Record<string, string> = {
  // Escudo
  Humano: "M8 1L14 3V8C14 11.5 11.4 14 8 15C4.6 14 2 11.5 2 8V3Z",
  // Machado de duas lâminas
  Orc: "M7 1H9V15H7ZM9.4 2.5C12.6 2.7 14.5 4.6 14.5 7S12.6 11.3 9.4 11.5ZM6.6 2.5C3.4 2.7 1.5 4.6 1.5 7S3.4 11.3 6.6 11.5Z",
  // Lua crescente
  "Elfo Noturno": "M10 1.3A6.8 6.8 0 1 0 14.8 10.6A5.6 5.6 0 0 1 10 1.3Z",
  // Caveira
  "Morto-vivo": `M8 1.5C4.4 1.5 2 4 2 7.2C2 9.2 3 10.6 4.5 11.3V14.5H11.5V11.3C13 10.6 14 9.2 14 7.2C14 4 11.6 1.5 8 1.5Z${circulo(5.6, 7.6, 1.5)}${circulo(10.4, 7.6, 1.5)}`,
  // Dado
  Aleatório: `M3.5 2H12.5A1.5 1.5 0 0 1 14 3.5V12.5A1.5 1.5 0 0 1 12.5 14H3.5A1.5 1.5 0 0 1 2 12.5V3.5A1.5 1.5 0 0 1 3.5 2Z${circulo(5.3, 5.3, 1.2)}${circulo(8, 8, 1.2)}${circulo(10.7, 10.7, 1.2)}`,
};

/**
 * Versão pequena (48 px, WebP, ~2 KB em vez de ~18 KB) para o ícone ao lado do nick, que aparece
 * com ~20 px. As de 96 px em PNG continuam para os avatares grandes e para os cartões (o Satori não lê WebP).
 */
export function urlIconeFaccaoPequeno(jogoId: JogoId, nome: string): string | null {
  const arq = arquivoFaccao(jogoId, nome);
  return arq ? `${BASE}/icones/racas-48/${arq}.webp` : null;
}
