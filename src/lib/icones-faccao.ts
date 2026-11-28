// Ícones próprios (desenhados para o site, sem arte dos jogos) para as raças do Warcraft III.
// Desenho em 16×16, preenchido com a cor da facção. Usados no selo do site e nos cartões.
// As outras facções (civilizações e deuses) continuam com o ponto colorido.

const circulo = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

export const ICONES_FACCAO: Record<string, string> = {
  // Escudo
  Humano: "M8 1L14 3V8C14 11.5 11.4 14 8 15C4.6 14 2 11.5 2 8V3Z",
  // Machado de duas lâminas
  Orc: "M7 1H9V15H7ZM9.4 2.5C12.6 2.7 14.5 4.6 14.5 7S12.6 11.3 9.4 11.5ZM6.6 2.5C3.4 2.7 1.5 4.6 1.5 7S3.4 11.3 6.6 11.5Z",
  // Lua crescente
  "Elfo Noturno": "M10 1.3A6.8 6.8 0 1 0 14.8 10.6A5.6 5.6 0 0 1 10 1.3Z",
  // Caveira
  "Morto-vivo": `M8 1.5C4.4 1.5 2 4 2 7.2C2 9.2 3 10.6 4.5 11.3V14.5H11.5V11.3C13 10.6 14 9.2 14 7.2C14 4 11.6 1.5 8 1.5Z${circulo(5.6, 7.6, 1.5)}${circulo(10.4, 7.6, 1.5)}`,
  // Dado
  Aleatório: `M3.5 2H12.5A1.5 1.5 0 0 1 14 3.5V12.5A1.5 1.5 0 0 1 12.5 14H3.5A1.5 1.5 0 0 1 2 12.5V3.5A1.5 1.5 0 0 1 3.5 2Z${circulo(5.3, 5.3, 1.2)}${circulo(8, 8, 1.2)}${circulo(10.7, 10.7, 1.2)}`,
};
