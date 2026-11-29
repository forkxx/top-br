import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Rodape } from "@/components/Rodape";
import "./globals.css";

const barlow = localFont({
  src: [
    { path: "./fonts/barlow-condensed-latin-600-normal.woff2", weight: "600" },
    { path: "./fonts/barlow-condensed-latin-700-normal.woff2", weight: "700" },
    // 800 e 800 itálico: títulos com cara de placar de transmissão.
    { path: "./fonts/barlow-condensed-latin-800-normal.woff2", weight: "800" },
    { path: "./fonts/barlow-condensed-latin-800-italic.woff2", weight: "800", style: "italic" },
  ],
  variable: "--font-barlow",
  display: "swap",
});

const inter = localFont({
  src: [
    { path: "./fonts/inter-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/inter-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/inter-latin-600-normal.woff2", weight: "600" },
    { path: "./fonts/inter-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Top BR",
    template: "%s · Top BR",
  },
  description:
    "Ranking dos melhores jogadores brasileiros de Warcraft III, Age of Mythology, Age of Empires II, Age of Empires IV e StarCraft II, com variações de posição e de ELO/MMR e cartões para redes sociais.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0a5a32" },
    { media: "(prefers-color-scheme: dark)", color: "#0d3b24" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${barlow.variable} ${inter.variable}`}>
      <body>
        {children}
        <Rodape />
      </body>
    </html>
  );
}
