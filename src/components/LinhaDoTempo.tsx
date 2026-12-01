import Link from "next/link";
import { dataHora, diaMes } from "@/lib/formato";
import type { Marco } from "@/lib/linha-tempo";

const VISIVEIS = 8;

const ICONES: Record<Marco["tipo"], string> = {
  inicio: "●",
  top15: "▲",
  top10: "▲",
  top3: "▲",
  subiu: "↑",
  lider: "★",
  recorde: "✦",
  raca: "⇄",
};

const NOMES_VISIVEIS = 6;

/** "Passou A, B e C" com link para o perfil de cada um; os excedentes viram "e mais N". */
function Passou({ lista }: { lista: NonNullable<Marco["passou"]> }) {
  const vis = lista.slice(0, NOMES_VISIVEIS);
  const resto = lista.length - vis.length;
  return (
    <span className="passou">
      Passou{" "}
      {vis.map((p, i) => (
        <span key={p.slug}>
          {i > 0 ? (i === vis.length - 1 && !resto ? " e " : ", ") : null}
          <Link href={`/jogador/${p.slug}`}>{p.nick}</Link>
        </span>
      ))}
      {resto ? ` e mais ${resto}` : null}
    </span>
  );
}

function Item({ m }: { m: Marco }) {
  return (
    <li className={`marco marco-${m.tipo}`}>
      <i aria-hidden="true">{ICONES[m.tipo]}</i>
      <div>
        <time dateTime={m.em}>{dataHora(new Date(m.em))}</time>
        <b>{m.titulo}</b>
        {m.detalhe ? <span className="meta">{m.detalhe}</span> : null}
        {m.passou?.length ? <Passou lista={m.passou} /> : null}
      </div>
    </li>
  );
}

/** Marcos da conta, do mais recente ao mais antigo. Os mais antigos ficam num "ver todos". */
export function LinhaDoTempo({ marcos, desde, rotulo }: { marcos: Marco[]; desde: string | null; rotulo: string }) {
  if (!marcos.length) return null;
  const primeiros = marcos.slice(0, VISIVEIS);
  const resto = marcos.slice(VISIVEIS);
  return (
    <div className="linha-tempo">
      <h3>
        Linha do tempo{" "}
        <span className="meta">
          · marcos no histórico de coletas do Top BR{desde ? `, desde ${diaMes(new Date(desde))}` : ""}; recordes de {rotulo} contam desde então
        </span>
      </h3>
      <ol>
        {primeiros.map((m, i) => (
          <Item key={i} m={m} />
        ))}
      </ol>
      {resto.length ? (
        <details>
          <summary>Ver os outros {resto.length} marcos</summary>
          <ol>
            {resto.map((m, i) => (
              <Item key={i} m={m} />
            ))}
          </ol>
        </details>
      ) : null}
    </div>
  );
}
