import { comSeta } from "@/lib/formato";

const W = 640;
const H = 280;
const M = { l: 48, r: 60, t: 22, b: 30 };

/**
 * Gráfico de linha do rating (ELO ou MMR), desenhado no servidor em SVG. Um ponto por coleta.
 * `inicio` ("02/12") quando a conta tem menos de 30 dias de coletas: o eixo e o selo dizem o início
 * real, em vez de "há 30 dias", para a linha não parecer 30 dias parados.
 */
export function GraficoElo({ pontos, rotulo = "ELO", inicio = null }: { pontos: number[]; rotulo?: string; inicio?: string | null }) {
  if (pontos.length < 2) {
    return <p className="meta">Ainda não há histórico suficiente para o gráfico.</p>;
  }
  const lo = Math.min(...pontos);
  const hi = Math.max(...pontos);
  const pad = Math.max(10, (hi - lo) * 0.15);
  const y0 = lo - pad;
  const y1 = hi + pad;
  const X = (i: number) => M.l + (i / (pontos.length - 1)) * (W - M.l - M.r);
  const Y = (v: number) => M.t + (1 - (v - y0) / (y1 - y0)) * (H - M.t - M.b);
  const ticks = [0, 1, 2, 3].map((i) => Math.round(y0 + ((y1 - y0) * i) / 3));
  const linha = pontos.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join("");
  const area = `${linha}L${X(pontos.length - 1)} ${H - M.b}L${X(0)} ${H - M.b}Z`;
  const ultimo = pontos[pontos.length - 1];
  const diff = ultimo - pontos[0];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${rotulo} foi de ${pontos[0]} para ${ultimo} ${inicio ? `desde ${inicio}` : "em 30 dias"}`}>
      <g fontSize="12" fill="var(--muted)">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={M.l} x2={W - M.r} y1={Y(t)} y2={Y(t)} stroke="var(--line)" />
            <text x={M.l - 8} y={Y(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        <text x={M.l} y={H - 10}>
          {inicio ? `desde ${inicio}` : "há 30 dias"}
        </text>
        <text x={W - M.r} y={H - 10} textAnchor="end">
          hoje
        </text>
      </g>
      <path d={area} fill="var(--jogo, var(--yellow))" opacity=".22" />
      <path d={linha} fill="none" stroke="var(--jogo, var(--up))" strokeWidth="3" strokeLinejoin="round" />
      <circle cx={X(pontos.length - 1)} cy={Y(ultimo)} r="5" fill="var(--jogo, var(--yellow))" stroke="var(--hdr)" strokeWidth="2" />
      <text x={X(pontos.length - 1) + 10} y={Y(ultimo) + 5} fontSize="15" fontWeight="700" fill="var(--ink)">
        {ultimo}
      </text>
      <text x={M.l + 8} y={M.t + 14} fontSize="13" fontWeight="600" fill={diff >= 0 ? "var(--up)" : "var(--down)"}>
        {comSeta(diff)} {inicio ? `desde ${inicio}` : "em 30 dias"}
      </text>
    </svg>
  );
}
