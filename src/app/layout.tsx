import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { CabecalhoCompacto } from "@/components/CabecalhoCompacto";
import { Rodape } from "@/components/Rodape";
import { DESCRICAO_SITE, NOME_SITE, SITE_URL, metadadosDaPagina } from "@/lib/compartilhar";
import "./globals.css";

// Pesos vizinhos dividem um arquivo (o navegador usa o mesmo desenho para os dois): 6 arquivos de
// fonte em vez de 8, menos bytes disputando a rede no carregamento do celular.
// Barlow 600 usa o arquivo 700; Inter 500 usa o arquivo 600.
const barlow = localFont({
  src: [
    { path: "./fonts/barlow-condensed-latin-700-normal.woff2", weight: "600 700" },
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
    { path: "./fonts/inter-latin-600-normal.woff2", weight: "500 600" },
    { path: "./fonts/inter-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  // Base das URLs relativas dos metadados; os links de compartilhamento já saem absolutos (lib/compartilhar.ts).
  metadataBase: new URL(`${SITE_URL}/`),
  ...metadadosDaPagina({ caminho: "/" }),
  title: {
    default: `${NOME_SITE} · Os melhores brasileiros do RTS`,
    template: `%s · ${NOME_SITE}`,
  },
  description: DESCRICAO_SITE,
  applicationName: NOME_SITE,
  authors: [{ name: "Forkxx", url: "https://github.com/forkxx" }],
  creator: "Forkxx",
  keywords: [
    "ranking brasileiro",
    "top BR",
    "RTS",
    "Warcraft III",
    "W3Champions",
    "Age of Mythology",
    "Age of Empires II",
    "Age of Empires IV",
    "StarCraft II",
    "ELO",
    "MMR",
  ],
  category: "games",
  formatDetection: { telephone: false, email: false, address: false },
  appleWebApp: { title: NOME_SITE, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0a5a32" },
    { media: "(prefers-color-scheme: dark)", color: "#0d3b24" },
  ],
};

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// Roda antes do React: guarda o pedido de instalação do navegador (o botão do rodapé usa depois)
// recarrega uma vez, sem cache, se o CSS não carregou (HTML velho de uma publicação anterior)
// e registra o service worker que torna o site instalável como aplicativo.
const SCRIPT_APP = `window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__pedidoInstalacao=e});
window.addEventListener("load",function(){try{var l=document.querySelectorAll('link[rel="stylesheet"]'),f=false;for(var i=0;i<l.length;i++){var s=l[i].sheet;if(!s||!s.cssRules.length)f=true}if(f&&!sessionStorage.getItem("topbr-recarga-css")){sessionStorage.setItem("topbr-recarga-css","1");var u=new URL(location.href);u.searchParams.set("v",Date.now());location.replace(u)}}catch(e){}});
if("serviceWorker"in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("${BASE_PATH}/sw.js",{scope:"${BASE_PATH}/"}).catch(function(){})});`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${barlow.variable} ${inter.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_APP }} />
        <CabecalhoCompacto />
        {children}
        <Rodape />
      </body>
    </html>
  );
}
