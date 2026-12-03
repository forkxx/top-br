import type { MetadataRoute } from "next";
import { DESCRICAO_SITE, NOME_SITE, SITE_URL } from "@/lib/compartilhar";

// Manifesto do app (ícone e cores ao "adicionar à tela inicial" no celular).
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: `${SITE_URL}/`,
    name: `${NOME_SITE} · Os melhores brasileiros do RTS`,
    short_name: NOME_SITE,
    description: DESCRICAO_SITE,
    lang: "pt-BR",
    start_url: `${SITE_URL}/`,
    scope: `${SITE_URL}/`,
    display: "standalone",
    background_color: "#05090a",
    theme_color: "#0a5a32",
    icons: [
      { src: `${SITE_URL}/icon.svg`, type: "image/svg+xml", sizes: "any" },
      { src: `${SITE_URL}/apple-icon.png`, type: "image/png", sizes: "180x180" },
      { src: `${SITE_URL}/icone-192.png`, type: "image/png", sizes: "192x192", purpose: "any" },
      { src: `${SITE_URL}/icone-512.png`, type: "image/png", sizes: "512x512", purpose: "any" },
    ],
  };
}
