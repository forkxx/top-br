// Cartões no build: o desenho fica em cartoes-desenho.tsx (sem dados nem arquivos, também usado
// pelo gerador de cartões de jogador no navegador). Aqui entram os recursos do build e o que
// depende do ImageResponse e da lista de cartões pré-gerados.

import "./recursos-servidor";
import { pngBrutoComCache, respostaCartao } from "./png-cartao";
import { CARTOES_DE_JOGADOR } from "./dados";
import { FONTES_CARTAO } from "./fontes-cartao";
import { rankingDoJogo } from "./ranking";
import { prepararCamadaCom, prepararCamadasCom, type Renderizador } from "./cartoes-desenho";
import type { JogoId } from "./tipos";

export * from "./cartoes-desenho";

/** No build, as camadas fixas são desenhadas pelo ImageResponse (com cache por conteúdo, ver png-cartao.ts). */
const renderizarNoBuild: Renderizador = async (elemento, largura, altura) => {
  const bytes = await pngBrutoComCache(elemento, { width: largura, height: altura });
  return `data:image/png;base64,${bytes.toString("base64")}`;
};

/** Desenha uma camada fixa uma vez (por chave) e guarda a imagem pronta. */
export function prepararCamada(chave: string, largura: number, altura: number, montar: Parameters<typeof prepararCamadaCom>[4]) {
  return prepararCamadaCom(renderizarNoBuild, chave, largura, altura, montar);
}

/**
 * Desenha uma vez, para o jogo, as camadas fixas dos cartões (fundo em todos os tamanhos e a moldura
 * colecionável em cada nível), para os PNGs reaproveitarem as imagens prontas. Chamar antes de montar.
 */
export function prepararCamadas(jogoId: JogoId) {
  return prepararCamadasCom(jogoId, renderizarNoBuild);
}

/** Jogadores com cartão pré-gerado no build (link fixo): só os ligados em dados/cartoes-jogador.json. */
export function jogadoresComCartao(jogoId: JogoId) {
  return rankingDoJogo(jogoId, "7d")
    .filter((l) => CARTOES_DE_JOGADOR.has(`${jogoId}|${l.jogador.slug}`))
    .map((l) => ({ slug: l.jogador.slug, nick: l.conta.nickNoJogo, posicao: l.atual.posicaoBR }));
}

export function imagemDesligada() {
  return respostaCartao(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#111", color: "#fff", fontSize: 28 }}>
        Cartões de jogador desligados
      </div>
    ),
    { width: 600, height: 200, fonts: FONTES_CARTAO },
  );
}
