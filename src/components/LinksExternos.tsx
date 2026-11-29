import type { LinkExterno } from "@/lib/perfis-externos";

/** Botões discretos para o perfil do jogador nos sites de referência. Abrem em nova aba. */
export function LinksExternos({ links }: { links: LinkExterno[] }) {
  return links.map((l) => (
    <a key={l.url} className="btn link-externo" href={l.url} target="_blank" rel="noopener noreferrer">
      Ver no {l.site} <span aria-hidden="true">↗</span>
      <span className="sr-only"> (abre em nova aba)</span>
    </a>
  ));
}
