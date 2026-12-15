import type { Metadata } from "next";
import { JOGOS, infoPeriodo } from "./jogos";
import type { Jogo, JogoId, Periodo } from "./tipos";

// Metadados de compartilhamento (Open Graph, Twitter/X, canonical): o que aparece quando alguém cola
// o link do site no WhatsApp, Discord, X, Facebook, Telegram etc. As redes exigem URLs absolutas,
// então tudo sai a partir de SITE_URL (domínio + basePath do GitHub Pages).

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Endereço público do site, sem barra no fim. No GitHub Pages: https://forkxx.github.io/top-br. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? `https://forkxx.github.io${BASE_PATH}`).replace(/\/$/, "");

export const NOME_SITE = "Top BR";
export const DESCRICAO_SITE =
  "Ranking dos melhores jogadores brasileiros de Warcraft III, Age of Mythology, Age of Empires II, Age of Empires IV e StarCraft II, com quem subiu, quem caiu e as variações de ELO/MMR em 24 horas, 48 horas, 7 dias e 30 dias.";

/** Tamanho padrão de imagem de compartilhamento (proporção 1,91:1). */
export const IMAGEM_COMPARTILHAR = { largura: 1200, altura: 630 };

/** Arquivos de imagem gerados no build em /compartilhar/: "site.png" e um por jogo ("wc3.png"…). */
export const IMAGENS_COMPARTILHAR = ["site", ...JOGOS.map((j) => j.id)] as const;

/** URL absoluta de um caminho do site ("/ranking/wc3/" → "https://forkxx.github.io/top-br/ranking/wc3/"). */
export function urlAbsoluta(caminho = "/") {
  return `${SITE_URL}${caminho.startsWith("/") ? caminho : `/${caminho}`}`;
}

/** URL absoluta da imagem de compartilhamento geral ou de um jogo. */
export function urlImagemCompartilhar(jogo?: JogoId) {
  return urlAbsoluta(`/compartilhar/${jogo ?? "site"}.png`);
}

/**
 * Metadados completos de uma página. O Next não junta openGraph/twitter de páginas diferentes (o da
 * página substitui o do layout por inteiro), então cada página monta o conjunto todo por aqui.
 */
export function metadadosDaPagina({
  titulo,
  descricao = DESCRICAO_SITE,
  caminho,
  jogo,
  altImagem,
  tipo = "website",
  urlImagem,
  tituloCompartilhar,
}: {
  /** Título sem o " · Top BR" (o modelo do layout acrescenta). Sem título = página inicial. */
  titulo?: string;
  descricao?: string;
  /** Caminho da página com barra no fim, como o site publica ("/ranking/wc3/"). */
  caminho: string;
  /** Jogo da página: usa a imagem do jogo em vez da imagem geral. */
  jogo?: JogoId;
  altImagem?: string;
  tipo?: "website" | "profile";
  /** Imagem própria da página (ex.: a do jogador), no lugar da do jogo. */
  urlImagem?: string;
  /** Título só da prévia do link (Open Graph/X), quando deve ser diferente do da aba. */
  tituloCompartilhar?: string;
}): Metadata {
  const url = urlAbsoluta(caminho);
  const tituloCompleto = tituloCompartilhar ?? (titulo ? `${titulo} · ${NOME_SITE}` : `${NOME_SITE} · Os melhores brasileiros do RTS`);
  const nomeJogo = jogo ? JOGOS.find((j) => j.id === jogo)?.nome : undefined;
  const imagem = {
    url: urlImagem ?? urlImagemCompartilhar(jogo),
    width: IMAGEM_COMPARTILHAR.largura,
    height: IMAGEM_COMPARTILHAR.altura,
    type: "image/png",
    alt: altImagem ?? (nomeJogo ? `Top BR: ranking dos brasileiros de ${nomeJogo}` : "Top BR: os melhores brasileiros do RTS"),
  };
  return {
    ...(titulo ? { title: titulo } : {}),
    description: descricao,
    alternates: { canonical: url },
    openGraph: {
      type: tipo,
      locale: "pt_BR",
      siteName: NOME_SITE,
      url,
      title: tituloCompleto,
      description: descricao,
      images: [imagem],
    },
    twitter: {
      card: "summary_large_image",
      title: tituloCompleto,
      description: descricao,
      images: [{ url: imagem.url, alt: imagem.alt }],
    },
  };
}

/** Descrição da página de ranking de um jogo num período (sem números, para não envelhecer no cache das redes). */
export function descricaoRanking(jogo: Jogo, periodo: Periodo) {
  const p = infoPeriodo(periodo);
  return `Top brasileiros de ${jogo.nome} (${jogo.modo}) por ${jogo.rating}, com quem subiu e quem caiu ${p.texto}. Dados de ${jogo.fonte}.`;
}
