// Tipos mínimos do gifenc (o pacote não traz os seus), só o que o gerador de GIF usa.
declare module "gifenc" {
  export type Paleta = number[][];
  export function quantize(rgba: Uint8Array | Uint8ClampedArray, maxCores: number, opcoes?: { format?: string }): Paleta;
  export function applyPalette(rgba: Uint8Array | Uint8ClampedArray, paleta: Paleta, formato?: string): Uint8Array;
  export function GIFEncoder(): {
    writeFrame(
      indice: Uint8Array,
      largura: number,
      altura: number,
      opcoes?: { palette?: Paleta; delay?: number; repeat?: number; transparent?: boolean },
    ): void;
    finish(): void;
    bytes(): Uint8Array<ArrayBuffer>;
  };
}
