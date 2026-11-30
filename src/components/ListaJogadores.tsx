"use client";

import Link from "@/components/LinkIntencao";
import { useMemo, useState, type CSSProperties } from "react";
import type { JogoId } from "@/lib/tipos";
import { Avatar } from "./Avatar";
import { IconeJogo } from "./IconeJogo";

export interface ItemJogador {
  id: string;
  slug: string;
  nick: string;
  fotoUrl: string | null;
  uf: string;
  jogos: { id: JogoId; sigla: string }[];
}

/** Chave de ordem: ignora símbolos no começo do nick ("_abacaxi_" fica no A); nick só de símbolos vai para o fim. */
function chaveOrdem(nick: string) {
  const s = nick.replace(/^[^\p{L}\p{N}]+/u, "").toLocaleLowerCase("pt-BR");
  return s || "￿";
}

const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("pt-BR");

/** Lista da página Jogadores, com busca pelo nick e filtro por jogo. */
export function ListaJogadores({ jogadores, jogos }: { jogadores: ItemJogador[]; jogos: { id: JogoId; sigla: string }[] }) {
  const [busca, setBusca] = useState("");
  const [jogo, setJogo] = useState<JogoId | null>(null);
  const ordenados = useMemo(
    () => [...jogadores].sort((a, b) => chaveOrdem(a.nick).localeCompare(chaveOrdem(b.nick), "pt-BR")),
    [jogadores],
  );
  const termo = semAcento(busca.trim());
  const visiveis = ordenados.filter((j) => (!jogo || j.jogos.some((x) => x.id === jogo)) && (!termo || semAcento(j.nick).includes(termo)));
  return (
    <>
      <div className="busca-jogadores">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar jogador pelo nick"
          aria-label="Buscar jogador pelo nick"
        />
        <div className="chips" role="group" aria-label="Filtrar por jogo">
          <button type="button" className="chip" aria-pressed={jogo === null} onClick={() => setJogo(null)}>
            Todos
          </button>
          {jogos.map((g) => (
            <button key={g.id} type="button" className="chip" aria-pressed={jogo === g.id} onClick={() => setJogo(jogo === g.id ? null : g.id)}>
              <IconeJogo id={g.id} />
              {g.sigla}
            </button>
          ))}
        </div>
      </div>
      <p className="meta busca-resumo" aria-live="polite">
        {termo || jogo ? `${visiveis.length.toLocaleString("pt-BR")} ${visiveis.length === 1 ? "jogador encontrado" : "jogadores encontrados"}` : null}
      </p>
      {visiveis.length === 0 ? <p className="pauta-vazia">Nenhum jogador com esse nick.</p> : null}
      <ul className="lista-jogadores">
        {visiveis.map((j, i) => (
          <li key={j.id} className={i < 40 ? "entrada" : undefined} style={i < 40 ? ({ "--i": i } as CSSProperties) : undefined}>
            <Link href={`/jogador/${j.slug}`}>
              <Avatar nome={j.nick} fotoUrl={j.fotoUrl} uf={j.uf} tamanho={44} />
              <span>
                <b title={j.nick}>{j.nick}</b>
                <span className="meta jogos-jogador">
                  {j.jogos.map((g) => (
                    <span key={g.id}>
                      <IconeJogo id={g.id} />
                      {g.sigla}
                    </span>
                  ))}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
