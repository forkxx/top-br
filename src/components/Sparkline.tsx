/** Mini gráfico de rating (ELO ou MMR). Verde se subiu no período, vermelho se caiu. */
export function Sparkline({
  pontos,
  largura = 84,
  altura = 26,
  rotulo = "ELO",
}: {
  pontos: number[];
  largura?: number;
  altura?: number;
  rotulo?: string;
}) {
  if (pontos.length < 2) return <span className="spark vazio" aria-hidden="true" style={{ width: largura, height: altura }} />;
  const lo = Math.min(...pontos);
  const hi = Math.max(...pontos);
  const faixa = hi - lo || 1;
  const p = 3;
  const X = (i: number) => p + (i / (pontos.length - 1)) * (largura - 2 * p);
  const Y = (v: number) => p + (1 - (v - lo) / faixa) * (altura - 2 * p);
  const d = pontos.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join("");
  const diff = pontos[pontos.length - 1] - pontos[0];
  const classe = diff > 0 ? "up" : diff < 0 ? "down" : "same";
  return (
    <svg
      className={`spark ${classe}`}
      width={largura}
      height={altura}
      viewBox={`0 0 ${largura} ${altura}`}
      role="img"
      aria-label={`${rotulo} de ${pontos[0]} para ${pontos[pontos.length - 1]}`}
    >
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={X(pontos.length - 1)} cy={Y(pontos[pontos.length - 1])} r="2.6" fill="currentColor" />
    </svg>
  );
}
