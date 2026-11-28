"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import type { Jogo, LinhaVisivel, Periodo } from "@/lib/tipos";
import { Avatar } from "./Avatar";
import { Destaques } from "./Destaques";
import { Podio } from "./Podio";
import { SeloFaccao } from "./SeloFaccao";
import { Sparkline } from "./Sparkline";
import { VariacaoElo, VariacaoPosicao } from "./Variacao";

export interface PeriodoInfo {
  id: Periodo;
  rotulo: string;
  texto: string;
  naJanela: string;
  /** Caminho da página deste período, sem o basePath. */
  href: string;
  /** Ainda não há coleta antiga o bastante para comparar neste período. */
  semHistorico?: boolean;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/**
 * Ranking com troca de período sem recarregar. Ao trocar, cada linha sai da
 * posição que tinha no início do período e desliza até a posição atual.
 */
export function RankingInterativo({
  jogo,
  dados,
  periodos,
  periodoInicial,
}: {
  jogo: Jogo;
  dados: Record<Periodo, LinhaVisivel[]>;
  periodos: PeriodoInfo[];
  periodoInicial: Periodo;
}) {
  const [periodo, setPeriodo] = useState<Periodo>(periodoInicial);
  const animar = useRef(false);
  const corpo = useRef<HTMLTableSectionElement>(null);
  const podio = useRef<HTMLDivElement>(null);
  const linhas = dados[periodo];
  const info = periodos.find((p) => p.id === periodo)!;

  const trocar = (e: MouseEvent<HTMLAnchorElement>, p: PeriodoInfo) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (p.id === periodo) return;
    animar.current = true;
    setPeriodo(p.id);
    window.history.replaceState(window.history.state, "", `${BASE}${p.href}`);
  };

  useLayoutEffect(() => {
    if (!animar.current) return;
    animar.current = false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const trs = Array.from(corpo.current?.querySelectorAll<HTMLTableRowElement>("tr[data-pos]") ?? []);
    if (trs.length) {
      const altura = trs[0].getBoundingClientRect().height;
      trs.forEach((tr, i) => {
        const pos = Number(tr.dataset.pos);
        const ant = Number(tr.dataset.ant) || null;
        // Sem posição anterior (estreia), a linha entra por baixo da tabela.
        const bruto = ant === null ? trs.length - 1 - i : ant - pos;
        // Limita o deslize ao espaço da própria tabela.
        const delta = Math.max(-i, Math.min(trs.length - 1 - i, bruto));
        if (!delta && ant !== null) return;
        tr.animate(
          [
            { transform: `translateY(${delta * altura}px)`, opacity: ant === null ? 0 : 0.55 },
            { transform: "translateY(0)", opacity: 1 },
          ],
          { duration: 520 + Math.min(Math.abs(delta), 14) * 22, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" },
        );
      });
    }
    podio.current?.querySelectorAll(".degrau").forEach((el, i) => {
      el.animate([{ transform: "translateY(10px)", opacity: 0.4 }, { transform: "none", opacity: 1 }], {
        duration: 420,
        delay: i * 60,
        easing: "ease-out",
        fill: "backwards",
      });
    });
  }, [periodo]);

  const resto = linhas.slice(3);

  return (
    <div className="wrap main">
      <div>
        <div className="bar">
          <h2>Ranking brasileiro · {jogo.sigla}</h2>
          <nav className="seg" aria-label="Período da variação">
            {periodos.map((p) => (
              <a key={p.id} href={`${BASE}${p.href}`} aria-current={p.id === periodo ? "page" : undefined} onClick={(e) => trocar(e, p)}>
                {p.rotulo}
              </a>
            ))}
          </nav>
        </div>
        <p className="meta legenda-periodo" aria-live="polite">
          {info.semHistorico
            ? `Sem dados ainda para comparar ${info.texto}: o histórico de coletas ainda não cobre esse período.`
            : `Setas e variações ${info.texto}.`}
        </p>
        <div ref={podio}>
          <Podio jogo={jogo} linhas={linhas.slice(0, 3)} />
        </div>
        <table className="tabela-ranking">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Var.</th>
              <th scope="col">Jogador</th>
              <th scope="col" className="hide-s">
                Tendência
              </th>
              <th scope="col" className="num">
                ELO
              </th>
              <th scope="col" className="num">
                Var. ELO
              </th>
              <th scope="col" className="num hide-m">
                Mundial
              </th>
            </tr>
          </thead>
          <tbody ref={corpo}>
            {resto.map((l) => (
              <tr key={l.id} data-pos={l.posicao} data-ant={l.posicaoAnterior ?? ""}>
                <td className="pos">{l.posicao}</td>
                <td>
                  <VariacaoPosicao linha={l} />
                </td>
                <td className="jog">
                  <Avatar nome={l.nick} fotoUrl={l.fotoUrl} uf={l.uf} tamanho={36} />
                  <span className="jog-txt">
                    <span className="nick">
                      <Link href={`/jogador/${l.slug}#${jogo.id}`}>{l.nick}</Link>
                      {l.verificado ? (
                        <span className="selo" title="Nacionalidade verificada" aria-label="verificado">
                          ✔
                        </span>
                      ) : null}
                    </span>
                    {l.faccao ? <SeloFaccao nome={l.faccao} cor={l.corFaccao} rotulo={jogo.rotuloFaccao} /> : null}
                  </span>
                </td>
                <td className="hide-s">
                  <Sparkline pontos={l.serie} />
                </td>
                <td className="num elo">{l.elo}</td>
                <td className="num">{l.novo || l.semHistorico ? <span className="same">–</span> : <VariacaoElo valor={l.variacaoElo} />}</td>
                <td className="num hide-m civ">{l.mundial ? `#${l.mundial}` : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="acoes">
          <Link className="btn forte" href={`/cartoes?jogo=${jogo.id}&periodo=${periodo}`}>
            Gerar cartões deste ranking
          </Link>
        </div>
      </div>
      <Destaques linhas={linhas} naJanela={info.naJanela} titulo={`Destaques ${info.texto}`} />
    </div>
  );
}
