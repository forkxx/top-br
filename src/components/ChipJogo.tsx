import type { CSSProperties } from "react";
import type { Jogo } from "@/lib/tipos";
import { IconeJogo } from "./IconeJogo";

/**
 * Selo do jogo: ícone + sigla. `comCor` pinta com a cor do jogo (quando fora de um .tema-jogo).
 * `soIcone` esconde a sigla e deixa só o ícone na cor do jogo (o nome fica para leitores de tela e na dica).
 */
export function ChipJogo({
  jogo,
  comCor,
  soIcone,
}: {
  jogo: Pick<Jogo, "id" | "sigla" | "nome" | "cor" | "corTexto">;
  comCor?: boolean;
  soIcone?: boolean;
}) {
  const estilo: CSSProperties | undefined = comCor ? { background: jogo.cor, color: jogo.corTexto } : undefined;
  if (soIcone) {
    return (
      <span className="chip-jogo chip-jogo-icone" style={estilo} title={jogo.nome}>
        <IconeJogo id={jogo.id} />
        <span className="sr-only">{jogo.nome}</span>
      </span>
    );
  }
  return (
    <span className="chip-jogo" style={estilo}>
      <IconeJogo id={jogo.id} />
      {jogo.sigla}
    </span>
  );
}
