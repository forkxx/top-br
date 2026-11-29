// Marca e créditos usados no rodapé do site e nos cartões.
export const MARCA = {
  site: "Top BR",
  autor: "Forkxx",
  /** Assinatura que aparece nos cartões e no rodapé do site. */
  assinatura: "by forkxx",
};

/** Texto de marca dos cartões e do rodapé: "TOP BR BY FORKXX". */
export const MARCA_CARTAO = `${MARCA.site} ${MARCA.assinatura}`.toUpperCase();

// Página do workflow de coleta no GitHub Actions. O botão "Run workflow" dela
// só funciona para quem tem permissão de escrita no repositório.
export const COLETA_MANUAL_URL = "https://github.com/forkxx/top-br/actions/workflows/coleta.yml";
/** Edição, no GitHub, da lista de jogadores com cartão de jogador ligado. */
export const EDITAR_CARTOES_URL = "https://github.com/forkxx/top-br/edit/main/dados/cartoes-jogador.json";


/**
 * Ícone da marca: três chevrons empilhados (ouro, prata e bronze), viewBox 48 × 48,
 * traço 6 com pontas arredondadas, gradiente metálico de dois tons e sombra deslocada. Os arquivos para uso fora do site ficam em `marca/`.
 */
export const LOGO_CHEVRONS = [
  { d: "M8 18l16-12 16 12", cor: "#f2c94c", claro: "#ffe28a", escuro: "#c8941e" },
  { d: "M8 30l16-12 16 12", cor: "#c0c8d0", claro: "#eef2f6", escuro: "#8e99a4" },
  { d: "M8 42l16-12 16 12", cor: "#cd7f32", claro: "#e8a066", escuro: "#9a5520" },
] as const;

/** Sombra dos chevrons: cópia escura deslocada para baixo e para a direita (unidades do viewBox 48). */
export const LOGO_SOMBRA = { dx: 1.2, dy: 2.4, cor: "rgba(0,0,0,0.35)" } as const;
