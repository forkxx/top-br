// Nome do arquivo JSON de cada animação do estúdio (/cartoes/animacao/<arquivo>.json), a partir da
// chave ("wc3|7d|Elfo Noturno|nivel" → "wc3-7d-elfo-noturno-nivel"). Módulo puro: usado no build e no navegador.
export function arquivoAnimacao(chave: string) {
  return (
    chave
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") + ".json"
  );
}
