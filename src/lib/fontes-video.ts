// Fontes dos vídeos (Barlow Condensed nos títulos, nicks e números; Inter nas datas e rótulos).
//
// O canvas não espera nem avisa quando uma fonte do site falha: desenha com a fonte do aparelho. E o navegador
// não tenta de novo uma @font-face que falhou, então todos os vídeos feitos até recarregar a página saíam com a
// letra errada (aconteceu com o peso 800 em 27/12/2026: o AoM da semana saiu com a letra do Android e o AoE2,
// gerado depois, com a certa). Por isso os vídeos baixam os próprios arquivos, com novas tentativas, e só são
// gerados com todos os pesos carregados.

const TITULO = "TopBR Video Titulo";
const TEXTO = "TopBR Video Texto";

/** Todos os pesos que o desenho dos vídeos usa. Inter 500 usa o arquivo 600, como no resto do site. */
const ARQUIVOS = [
  { familia: TITULO, peso: "700", url: new URL("../app/fonts/barlow-condensed-latin-700-normal.woff2", import.meta.url).href },
  { familia: TITULO, peso: "800", url: new URL("../app/fonts/barlow-condensed-latin-800-normal.woff2", import.meta.url).href },
  { familia: TEXTO, peso: "500", url: new URL("../app/fonts/inter-latin-600-normal.woff2", import.meta.url).href },
  { familia: TEXTO, peso: "700", url: new URL("../app/fonts/inter-latin-700-normal.woff2", import.meta.url).href },
];

/** Esperas antes de cada nova tentativa (ms). */
const ESPERAS = [500, 1500, 4000];

export type FontesVideo = { titulo: string; texto: string };

/** As famílias para o canvas. As do site ficam de reserva só para a prévia, enquanto as dos vídeos não chegam. */
export function fontesVideo(): FontesVideo {
  const css = getComputedStyle(document.documentElement);
  const titulo = css.getPropertyValue("--font-barlow").trim() || "'Barlow Condensed', 'Arial Narrow', sans-serif";
  const texto = css.getPropertyValue("--font-inter").trim() || "Inter, system-ui, sans-serif";
  return { titulo: `"${TITULO}", ${titulo}`, texto: `"${TEXTO}", ${texto}` };
}

async function baixarFonte({ familia, peso, url }: (typeof ARQUIVOS)[number]) {
  for (let i = 0; ; i++) {
    try {
      // Nas novas tentativas, ignora a cópia do navegador: ela pode ser a que veio com defeito.
      const r = await fetch(url, i ? { cache: "reload" } : undefined);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const fonte = await new FontFace(familia, await r.arrayBuffer(), { weight: peso }).load();
      document.fonts.add(fonte);
      return;
    } catch (e) {
      if (i >= ESPERAS.length) throw new Error(`fonte ${familia} ${peso}: ${e instanceof Error ? e.message : String(e)}`);
      await new Promise((ok) => setTimeout(ok, ESPERAS[i]));
    }
  }
}

const prontas = new Map<string, Promise<void>>();

/** Espera todos os pesos dos vídeos. Rejeita se algum não vier; a próxima chamada tenta de novo só os que faltam. */
export async function carregarFontesVideo(): Promise<void> {
  await Promise.all(
    ARQUIVOS.map((a) => {
      const chave = `${a.familia}|${a.peso}`;
      let p = prontas.get(chave);
      if (!p) {
        p = baixarFonte(a).catch((e) => {
          prontas.delete(chave);
          throw e;
        });
        prontas.set(chave, p);
      }
      return p;
    }),
  );
}
