// Ajudantes de H.264 para montar o MP4 quando o codificador do navegador não entrega a configuração do
// decodificador (o "avcC"). O Firefox, por exemplo, pode mandar os quadros sem `decoderConfig`. Nesse caso o
// Estúdio pede o vídeo no formato Annex B (os parâmetros SPS/PPS vêm dentro dos próprios quadros-chave), monta o
// avcC a partir deles e converte cada quadro para o formato do MP4 (tamanho de 4 bytes antes de cada NAL).

/** Separa um trecho Annex B (00 00 01 / 00 00 00 01) nas suas unidades NAL, sem os códigos de início. */
export function separarNals(dados: Uint8Array): Uint8Array[] {
  const nals: Uint8Array[] = [];
  const n = dados.length;
  let inicio = -1;
  let i = 0;
  while (i + 2 < n) {
    if (dados[i] === 0 && dados[i + 1] === 0 && dados[i + 2] === 1) {
      if (inicio >= 0) {
        // tira o zero extra do código de 4 bytes (e zeros de enchimento) do fim do NAL anterior
        let fim = i;
        while (fim > inicio && dados[fim - 1] === 0) fim--;
        if (fim > inicio) nals.push(dados.subarray(inicio, fim));
      }
      i += 3;
      inicio = i;
    } else {
      i++;
    }
  }
  if (inicio >= 0 && inicio < n) nals.push(dados.subarray(inicio, n));
  return nals;
}

/** True se o trecho começa com um código de início Annex B. */
export function ehAnnexB(dados: Uint8Array): boolean {
  return (
    dados.length > 3 &&
    dados[0] === 0 &&
    dados[1] === 0 &&
    (dados[2] === 1 || (dados[2] === 0 && dados[3] === 1))
  );
}

const tipoNal = (nal: Uint8Array) => nal[0] & 0x1f;

/** Converte um quadro Annex B no formato do MP4 e devolve também SPS/PPS que vierem nele. */
export function annexBParaAvcc(dados: Uint8Array): { quadro: Uint8Array; sps: Uint8Array[]; pps: Uint8Array[] } {
  const sps: Uint8Array[] = [];
  const pps: Uint8Array[] = [];
  const resto: Uint8Array[] = [];
  for (const nal of separarNals(dados)) {
    const t = tipoNal(nal);
    if (t === 7) sps.push(nal);
    else if (t === 8) pps.push(nal);
    else if (t === 9) continue; // delimitador de quadro: não vai no MP4
    else resto.push(nal);
  }
  const total = resto.reduce((s, nal) => s + 4 + nal.length, 0);
  const quadro = new Uint8Array(total);
  let o = 0;
  for (const nal of resto) {
    const len = nal.length;
    quadro[o] = (len >>> 24) & 0xff;
    quadro[o + 1] = (len >>> 16) & 0xff;
    quadro[o + 2] = (len >>> 8) & 0xff;
    quadro[o + 3] = len & 0xff;
    quadro.set(nal, o + 4);
    o += 4 + len;
  }
  return { quadro, sps, pps };
}

/** Monta o AVCDecoderConfigurationRecord (avcC) a partir de SPS e PPS. */
export function montarAvcC(sps: Uint8Array[], pps: Uint8Array[]): Uint8Array {
  if (!sps.length || !pps.length) throw new Error("SPS/PPS ausentes");
  const s0 = sps[0];
  const partes: number[] = [1, s0[1], s0[2], s0[3], 0xff, 0xe0 | sps.length];
  for (const s of sps) partes.push((s.length >> 8) & 0xff, s.length & 0xff, ...s);
  partes.push(pps.length);
  for (const p of pps) partes.push((p.length >> 8) & 0xff, p.length & 0xff, ...p);
  return new Uint8Array(partes);
}

/** Texto do codec ("avc1.64002A") tirado do SPS: perfil, restrições e nível. */
export function codecDoSps(sps: Uint8Array): string {
  const hex = (b: number) => b.toString(16).padStart(2, "0").toUpperCase();
  return `avc1.${hex(sps[1])}${hex(sps[2])}${hex(sps[3])}`;
}

/** Separa um quadro já no formato do MP4 (tamanho de 4 bytes + NAL), ou null se os tamanhos não fecharem. */
export function separarNalsAvcc(dados: Uint8Array): Uint8Array[] | null {
  const nals: Uint8Array[] = [];
  let o = 0;
  while (o + 4 <= dados.length) {
    const len = ((dados[o] << 24) | (dados[o + 1] << 16) | (dados[o + 2] << 8) | dados[o + 3]) >>> 0;
    if (len === 0 || o + 4 + len > dados.length) return null;
    nals.push(dados.subarray(o + 4, o + 4 + len));
    o += 4 + len;
  }
  return o === dados.length && nals.length ? nals : null;
}

/**
 * Deixa um quadro do codificador no formato do MP4, venha ele em Annex B ou já com tamanhos, e devolve os
 * SPS/PPS que vierem junto (para montar o avcC quando o navegador não entrega a configuração).
 */
export function normalizarQuadro(dados: Uint8Array): { quadro: Uint8Array; sps: Uint8Array[]; pps: Uint8Array[] } {
  if (!ehAnnexB(dados)) {
    const nals = separarNalsAvcc(dados);
    if (nals) {
      const sps = nals.filter((n) => tipoNal(n) === 7);
      const pps = nals.filter((n) => tipoNal(n) === 8);
      return { quadro: dados, sps, pps };
    }
  }
  return annexBParaAvcc(dados);
}
