import { LOGO_CHEVRONS } from "@/lib/marca";

/** Ícone da marca (chevron triplo ouro, prata e bronze). */
export function LogoIcone({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <g fill="none" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        {LOGO_CHEVRONS.map((c) => (
          <path key={c.d} d={c.d} stroke={c.cor} />
        ))}
      </g>
    </svg>
  );
}
