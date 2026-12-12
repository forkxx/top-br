import Link from "@/components/LinkIntencao";
import type { CSSProperties } from "react";
import { destaquesDoRanking } from "@/lib/destaques";
import { comSeta } from "@/lib/formato";
import { racaAvatar } from "@/lib/faccoes";
import { rotuloRating } from "@/lib/jogos";
import type { LinhaVisivel } from "@/lib/tipos";
import { Avatar } from "./Avatar";

export type TipoDestaque = "alta" | "queda" | "elo" | "novo" | "lider";

export interface ItemDestaque {
  tipo: TipoDestaque;
  titulo: string;
  linha: LinhaVisivel | null;
  /** Número grande do cartão, ex.: "▲ 7" ou "+84". */
  valor: string;
  texto: string;
  vazio: string;
}

/** Sem histórico no período: os quatro destaques ficariam vazios, então vira uma linha só. */
export function destaquesSemDados(linhas: LinhaVisivel[]) {
  return linhas.length === 0 || !!linhas[0].semHistorico;
}

export const TEXTO_SEM_DESTAQUES = "Sem destaques ainda: o histórico de coletas ainda não cobre o período.";

/**
 * `maisElo`: quem mais ganhou ELO/MMR entre todos os BRs (maisEloDoPeriodo), calculado no build. Sem ele,
 * vale o das linhas recebidas (top 100).
 */
export function itensDestaque(linhas: LinhaVisivel[], naJanela: string, maisElo?: LinhaVisivel | null): ItemDestaque[] {
  const d = { ...destaquesDoRanking(linhas), ...(maisElo !== undefined ? { maisElo } : {}) };
  const semDados = linhas.length === 0 || linhas[0].semHistorico;
  const rating = linhas[0] ? rotuloRating(linhas[0].jogoId) : "ELO";
  const itens: ItemDestaque[] = [
    {
      tipo: "alta",
      titulo: "Maior subida",
      linha: d.maiorAlta,
      valor: d.maiorAlta ? `▲ ${d.maiorAlta.variacaoPosicao}` : "",
      texto: d.maiorAlta ? `posições ${naJanela}, agora #${d.maiorAlta.posicao}` : "",
      vazio: "Ninguém subiu no período",
    },
    {
      tipo: "queda",
      titulo: "Maior queda",
      linha: d.maiorQueda,
      valor: d.maiorQueda ? `▼ ${-d.maiorQueda.variacaoPosicao}` : "",
      texto: d.maiorQueda ? `posições ${naJanela}, agora #${d.maiorQueda.posicao}` : "",
      vazio: "Ninguém caiu no período",
    },
    {
      tipo: "elo",
      titulo: `Mais ${rating} ganho`,
      linha: d.maisElo,
      valor: d.maisElo ? comSeta(d.maisElo.variacaoElo) : "",
      texto: d.maisElo ? `de ${rating} ${naJanela}, agora com ${d.maisElo.elo}` : "",
      vazio: `Ninguém ganhou ${rating} no período`,
    },
    d.estreante
      ? {
          tipo: "novo",
          titulo: "Novo no top",
          linha: d.estreante,
          valor: `#${d.estreante.posicao}`,
          texto: "entrou direto nessa posição",
          vazio: "",
        }
      : {
          tipo: "novo",
          titulo: "Novo no top",
          linha: null,
          valor: "",
          texto: "",
          vazio: "Nenhuma estreia no período",
        },
  ];
  return semDados ? itens.map((i) => ({ ...i, vazio: "Sem dados ainda para o período" })) : itens;
}

/** Cartão de um destaque. */
export function CartaoDestaque({
  item,
  indice,
}: {
  item: ItemDestaque;
  /** Ordem na cascata de entrada. */
  indice?: number;
}) {
  const l = item.linha;
  return (
    <div className={`hl hl-${item.tipo} entrada`} style={{ "--i": indice ?? 0 } as CSSProperties}>
      <div className="hl-topo">
        <small>{item.titulo}</small>
      </div>
      {l ? (
        <div className="hl-corpo">
          <Avatar nome={l.nick} fotoUrl={l.fotoUrl} uf={l.uf} tamanho={44} raca={racaAvatar(l.jogoId, l)} />
          <div>
            <strong>
              <Link href={`/jogador/${l.slug}#${l.jogoId}`}>{l.nick}</Link>
            </strong>
            <p>
              <b className="hl-valor">{item.valor}</b> {item.texto}
            </p>
          </div>
        </div>
      ) : (
        <p className="hl-vazio">{item.vazio}</p>
      )}
    </div>
  );
}

export function Destaques({ linhas, naJanela, titulo, maisElo }: { linhas: LinhaVisivel[]; naJanela: string; titulo?: string; maisElo?: LinhaVisivel | null }) {
  return (
    <aside className="side" aria-label={titulo ?? "Destaques do período"}>
      {titulo ? <h3 className="side-titulo">{titulo}</h3> : null}
      {destaquesSemDados(linhas) ? (
        <p className="pauta-vazia">{TEXTO_SEM_DESTAQUES}</p>
      ) : (
        itensDestaque(linhas, naJanela, maisElo).map((item, i) => <CartaoDestaque item={item} key={item.tipo} indice={i + 3} />)
      )}
    </aside>
  );
}
