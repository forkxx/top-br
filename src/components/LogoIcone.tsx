import { useId } from "react";
import { LOGO_CHEVRONS, LOGO_SOMBRA } from "@/lib/marca";

/** Ícone da marca (chevron triplo ouro, prata e bronze, com metal e sombra). */
export function LogoIcone({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        {LOGO_CHEVRONS.map((c, i) => (
          <linearGradient key={c.d} id={`${id}m${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c.claro} />
            <stop offset="1" stopColor={c.escuro} />
          </linearGradient>
        ))}
      </defs>
      <g fill="none" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        <g transform={`translate(${LOGO_SOMBRA.dx} ${LOGO_SOMBRA.dy})`} stroke={LOGO_SOMBRA.cor}>
          {LOGO_CHEVRONS.map((c) => (
            <path key={c.d} d={c.d} />
          ))}
        </g>
        {LOGO_CHEVRONS.map((c, i) => (
          <path key={c.d} d={c.d} stroke={`url(#${id}m${i})`} />
        ))}
      </g>
    </svg>
  );
}
