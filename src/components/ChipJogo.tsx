import type { CSSProperties } from "react";
import type { Jogo } from "@/lib/tipos";
import { IconeJogo } from "./IconeJogo";

/** Selo do jogo: ícone + sigla. `comCor` pinta com a cor do jogo (quando fora de um .tema-jogo). */
export function ChipJogo({ jogo, comCor }: { jogo: Pick<Jogo, "id" | "sigla" | "cor" | "corTexto">; comCor?: boolean }) {
  const estilo: CSSProperties | undefined = comCor ? { background: jogo.cor, color: jogo.corTexto } : undefined;
  return (
    <span className="chip-jogo" style={estilo}>
      <IconeJogo id={jogo.id} />
      {jogo.sigla}
    </span>
  );
}
