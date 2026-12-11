// Peças visuais compartilhadas pelos cartões gerais (relatório e contas brasileiras nas rankeds):
// o fundo verde, o selo do jogo e o painel na cor do jogo. Desenhado pelo ImageResponse (Satori):
// só flexbox e estilos inline. (O cartão "Brasil no top mundial" que nasceu aqui foi removido.)

import { prepararCamada, chaveFundo, rgba, svgFundoJogo } from "./cartoes";
import { FORMATOS } from "./cartoes-config";
import { GERAL } from "./cartoes-variacao";
import { misturar } from "./carta";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import type { Jogo } from "./tipos";


/** Desenha uma vez o fundo verde do cartão em cada formato. */
export async function prepararCamadasMundial() {
  await Promise.all(FORMATOS.map((f) => prepararCamada(chaveFundo(GERAL, f.largura, f.altura), f.largura, f.altura, () => svgFundoJogo(GERAL, f.largura, f.altura))));
}

/** Selo do jogo: ícone e sigla sobre a cor do jogo, como na página Mundial. */
export function SeloJogo({ jogo, s }: { jogo: Jogo; s: number }) {
  const icone = iconeJogoCartao(jogo.id);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10 * s,
        height: 54 * s,
        padding: `0 ${18 * s}px 0 ${8 * s}px`,
        borderRadius: 14 * s,
        background: `linear-gradient(160deg, ${misturar(jogo.cor, "#ffffff", 0.18)}, ${jogo.cor})`,
        color: jogo.corTexto,
        fontFamily: "Barlow, CJK",
        fontSize: 32 * s,
        letterSpacing: 1,
        boxShadow: `0 0 ${24 * s}px ${rgba(jogo.cor, 0.45)}`,
      }}
    >
      {icone ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
        <img src={icone} width={42 * s} height={42 * s} alt="" style={{ width: 42 * s, height: 42 * s }} />
      ) : null}
      {jogo.sigla.toUpperCase()}
    </div>
  );
}

/** Painel de um jogo: borda superior na cor do jogo e fundo escuro translúcido. */
export function estiloPainel(jogo: Jogo, s: number) {
  return {
    display: "flex",
    borderRadius: 22 * s,
    border: `${1.5 * s}px solid rgba(255,255,255,0.14)`,
    borderTopWidth: 6 * s,
    borderTopColor: jogo.cor,
    backgroundColor: "rgba(4,10,7,0.62)",
    backgroundImage: `linear-gradient(180deg, ${rgba(jogo.cor, 0.16)} 0%, ${rgba(jogo.cor, 0)} 55%)`,
    // Brilho na cor do jogo em volta do painel.
    boxShadow: `0 0 ${46 * s}px ${rgba(jogo.cor, 0.55)}`,
    position: "relative",
    overflow: "hidden",
  } as const;
}

