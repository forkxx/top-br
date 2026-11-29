// Marca e créditos usados no rodapé do site e nos cartões.
export const MARCA = {
  site: "Top BR",
  autor: "Max",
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
 * traço 6 com pontas arredondadas. Os arquivos para uso fora do site ficam em `marca/`.
 */
export const LOGO_CHEVRONS = [
  { d: "M8 18l16-12 16 12", cor: "#f2c94c" },
  { d: "M8 30l16-12 16 12", cor: "#c0c8d0" },
  { d: "M8 42l16-12 16 12", cor: "#cd7f32" },
] as const;
