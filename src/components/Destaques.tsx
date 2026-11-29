import Link from "next/link";
import type { CSSProperties } from "react";
import { destaquesDoRanking } from "@/lib/destaques";
import { comSeta } from "@/lib/formato";
import { racaAvatar } from "@/lib/faccoes";
import { rotuloRating } from "@/lib/jogos";
import type { Jogo, LinhaVisivel } from "@/lib/tipos";
import { Avatar } from "./Avatar";
import { ChipJogo } from "./ChipJogo";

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

export function itensDestaque(linhas: LinhaVisivel[], naJanela: string): ItemDestaque[] {
  const d = destaquesDoRanking(linhas);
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

/** Cartão de um destaque. `sigla` e `cor` aparecem nos destaques gerais, que misturam jogos. */
export function CartaoDestaque({
  item,
  jogo,
  indice,
}: {
  item: ItemDestaque;
  jogo?: Pick<Jogo, "id" | "sigla" | "cor" | "corTexto">;
  /** Ordem na cascata de entrada. */
  indice?: number;
}) {
  const l = item.linha;
  return (
    <div className={`hl hl-${item.tipo} entrada`} style={{ "--i": indice ?? 0 } as CSSProperties}>
      <div className="hl-topo">
        <small>{item.titulo}</small>
        {jogo ? (
<ChipJogo jogo={jogo} comCor />
        ) : null}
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

export function Destaques({ linhas, naJanela, titulo }: { linhas: LinhaVisivel[]; naJanela: string; titulo?: string }) {
  return (
    <aside className="side" aria-label={titulo ?? "Destaques do período"}>
      {titulo ? <h3 className="side-titulo">{titulo}</h3> : null}
      {itensDestaque(linhas, naJanela).map((item, i) => (
        <CartaoDestaque item={item} key={item.tipo} indice={i + 3} />
      ))}
    </aside>
  );
}
