import type { ComVariacao } from "@/lib/tipos";

function Seta({ paraBaixo }: { paraBaixo?: boolean }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path d={paraBaixo ? "M1 2.5h8L5 8.5z" : "M5 1.5l4 6H1z"} fill="currentColor" />
    </svg>
  );
}

/** Seta de variação de posição: verde se subiu, vermelha se caiu, traço se ficou. */
export function VariacaoPosicao({ linha }: { linha: Pick<ComVariacao, "novo" | "variacaoPosicao" | "semHistorico"> }) {
  if (linha.semHistorico)
    return (
      <span className="var same" title="Sem dados ainda para este período" aria-label="sem dados ainda">
        –
      </span>
    );
  if (linha.novo) return <span className="var new">NOVO</span>;
  const d = linha.variacaoPosicao;
  if (d > 0)
    return (
      <span className="var up" aria-label={`subiu ${d}`}>
        <Seta />
        {d}
      </span>
    );
  if (d < 0)
    return (
      <span className="var down" aria-label={`caiu ${-d}`}>
        <Seta paraBaixo />
        {-d}
      </span>
    );
  return (
    <span className="var same" aria-label="estável">
      –
    </span>
  );
}

/** Variação de ELO/MMR no mesmo padrão das posições: ▲ verde com o valor, ▼ vermelha, traço se não mudou. */
export function VariacaoElo({ valor, rotulo = "pontos" }: { valor: number; rotulo?: string }) {
  if (valor > 0)
    return (
      <span className="var up var-elo" aria-label={`ganhou ${valor} ${rotulo}`}>
        <Seta />
        {valor}
      </span>
    );
  if (valor < 0)
    return (
      <span className="var down var-elo" aria-label={`perdeu ${-valor} ${rotulo}`}>
        <Seta paraBaixo />
        {-valor}
      </span>
    );
  return (
    <span className="var same var-elo" aria-label={`sem variação de ${rotulo}`}>
      –
    </span>
  );
}
