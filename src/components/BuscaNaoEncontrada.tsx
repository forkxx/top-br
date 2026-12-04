"use client";

// Página não encontrada: busca de jogador e, quando o endereço é de um perfil (/jogador/<nick>/),
// os nicks mais parecidos com o que estava no endereço. Os nomes vêm de /busca.json.

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

type Item = [slug: string, nick: string, jogo: string, pos: number];

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const normalizar = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Distância de edição (Levenshtein), para "patto" achar "pato". */
function distancia(a: string, b: string) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let ant = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, ant + (a[i - 1] === b[j - 1] ? 0 : 1));
      ant = t;
    }
  }
  return d[b.length];
}

function Resultado({ it }: { it: Item }) {
  return (
    <li>
      <Link href={`/jogador/${it[0]}`} prefetch={false}>
        <b>{it[1]}</b>
        <small>{it[3] ? `${it[2]} · #${it[3]} do Brasil` : it[2]}</small>
      </Link>
    </li>
  );
}

const semInscricao = () => () => {};
/** Slug pedido quando o endereço era /jogador/<slug> e o perfil não existe. */
function lerPedido() {
  const m = window.location.pathname.slice(BASE.length).match(/^\/jogador\/([^/]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

export function BuscaNaoEncontrada() {
  const [itens, setItens] = useState<Item[] | null>(null);
  const [q, setQ] = useState("");
  const pedido = useSyncExternalStore(semInscricao, lerPedido, () => null);
  useEffect(() => {
    fetch(`${BASE}/busca.json`)
      .then((r) => (r.ok ? r.json() : []))
      .then((x: Item[]) => setItens(x))
      .catch(() => setItens([]));
  }, []);
  const sugestoes = useMemo(() => {
    if (!pedido || !itens) return [];
    const alvo = normalizar(pedido);
    return itens
      .map((it) => {
        const s = normalizar(it[0]);
        const dist = Math.min(distancia(alvo, s), distancia(alvo, normalizar(it[1])));
        // Melhor posição desempata: o PaTo #1 vem antes de um "pato" fora do top.
        return { it, nota: dist - (s.startsWith(alvo) || alvo.startsWith(s) ? 0.5 : 0) + (it[3] ? 0 : 0.3) };
      })
      .filter((x) => x.nota <= Math.max(2, alvo.length * 0.34))
      .sort((a, b) => a.nota - b.nota || (a.it[3] || 1e9) - (b.it[3] || 1e9))
      .slice(0, 3)
      .map((x) => x.it);
  }, [pedido, itens]);
  const termo = normalizar(q);
  const achados = termo && itens ? itens.filter((it) => normalizar(it[1]).includes(termo)).sort((a, b) => (a[3] || 1e9) - (b[3] || 1e9)).slice(0, 8) : [];
  return (
    <div className="nao-encontrada">
      {pedido ? (
        <section aria-labelledby="quis-dizer">
          <p className="meta">
            Endereço: <code>/jogador/{pedido}/</code>
          </p>
          <h2 id="quis-dizer">Você quis dizer</h2>
          {itens === null ? <p className="meta">Procurando nicks parecidos…</p> : sugestoes.length ? <ul className="lista-sugestoes">{sugestoes.map((it) => <Resultado key={it[0]} it={it} />)}</ul> : <p className="meta">Nenhum nick parecido com esse.</p>}
        </section>
      ) : null}
      <label className="busca-404">
        <span className="sr-only">Buscar jogador pelo nick</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar jogador pelo nick" />
      </label>
      {termo ? achados.length ? <ul className="lista-sugestoes">{achados.map((it) => <Resultado key={it[0]} it={it} />)}</ul> : <p className="meta">{itens ? "Nenhum jogador com esse nick." : "Carregando…"}</p> : null}
    </div>
  );
}
