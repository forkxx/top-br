import { comSinal } from "@/lib/formato";
import type { LinhaRanking } from "@/lib/tipos";

export function VariacaoPosicao({ linha }: { linha: Pick<LinhaRanking, "novo" | "variacaoPosicao"> }) {
  if (linha.novo) return <span className="new">NOVO</span>;
  const d = linha.variacaoPosicao;
  if (d > 0)
    return (
      <span className="up" aria-label={`subiu ${d}`}>
        ▲ {d}
      </span>
    );
  if (d < 0)
    return (
      <span className="down" aria-label={`caiu ${-d}`}>
        ▼ {-d}
      </span>
    );
  return (
    <span className="same" aria-label="estável">
      –
    </span>
  );
}

export function VariacaoElo({ valor }: { valor: number }) {
  return <span className={valor > 0 ? "up" : valor < 0 ? "down" : "same"}>{comSinal(valor)}</span>;
}
