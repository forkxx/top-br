import type { CSSProperties } from "react";
import { tierDaCarta } from "@/lib/carta";
import { taxaVitoria } from "@/lib/formato";
import { MARCA_CARTAO } from "@/lib/marca";
import { LogoIcone } from "./LogoIcone";
import type { EntradaRanking, Jogo } from "@/lib/tipos";
import { racaAvatar } from "@/lib/faccoes";
import { Avatar } from "./Avatar";
import { ChipJogo } from "./ChipJogo";
import { Contador } from "./Contador";
import { IconeRaca } from "./SeloFaccao";

/** Carta colecionável do jogador no perfil. A mesma carta sai em PNG no estúdio de cartões. */
export function CartaJogador({
  jogo,
  nick,
  fotoUrl,
  uf,
  faccao,
  corFaccao,
  atual,
}: {
  jogo: Jogo;
  nick: string;
  fotoUrl: string | null;
  uf: string;
  faccao: string;
  corFaccao: string;
  atual: EntradaRanking;
}) {
  const tier = tierDaCarta(atual.posicaoBR, jogo.cor, jogo.corTexto);
  // Fontes sem vitórias e derrotas (SC2 pela CBSC2) gravam 0 e 0: mostra traço em vez de "0-0" e "0%".
  const temVD = atual.vitorias + atual.derrotas > 0;
  const estilo = {
    "--t-claro": tier.claro,
    "--t-cor": tier.cor,
    "--t-escuro": tier.escuro,
    "--t-texto": tier.texto,
  } as CSSProperties;
  return (
    <figure className={`carta carta-${tier.id}`} style={estilo} aria-label={`Carta de ${nick}`}>
      <div className="carta-in">
        <div className="carta-topo">
          <span className="carta-pos" title={tier.nome ? `Moldura ${tier.nome.toLowerCase()}` : undefined}>
            #{atual.posicaoBR}
            <small>BR</small>
          </span>
          <ChipJogo jogo={jogo} comCor />
        </div>
        <div className="carta-retrato">
          <Avatar nome={nick} fotoUrl={fotoUrl} tamanho={150} className="carta-avatar" raca={racaAvatar(jogo.id, { faccao, fotoUrl })} />
        </div>
        <figcaption className="carta-nick">
          {faccao && !racaAvatar(jogo.id, { faccao, fotoUrl }) ? <IconeRaca jogoId={jogo.id} nome={faccao} cor={corFaccao} rotulo={jogo.rotuloFaccao} /> : null}
          <span>{nick}</span>
        </figcaption>
        <div className="carta-sub">
          <span>Brasil{uf ? ` · ${uf}` : ""}</span>
        </div>
        <div className="carta-base">
          <div className="carta-elo">
            <small>{jogo.rating}</small>
            <Contador valor={atual.elo} className="num" />
          </div>
          <dl className="carta-stats">
            <div>
              <dt>Mundial</dt>
              <dd title={jogo.posicaoMundialEstimada ? "Posição mundial estimada" : undefined}>{atual.posicaoMundial ? `${jogo.posicaoMundialEstimada ? "~" : ""}#${atual.posicaoMundial}` : "–"}</dd>
            </div>
            <div>
              <dt>V-D</dt>
              <dd>{temVD ? `${atual.vitorias}-${atual.derrotas}` : "–"}</dd>
            </div>
            <div>
              <dt>Vitórias</dt>
              <dd>{temVD ? `${taxaVitoria(atual.vitorias, atual.derrotas)}%` : "–"}</dd>
            </div>
          </dl>
        </div>
        <div className="carta-marca">
          <LogoIcone />
          {MARCA_CARTAO}
        </div>
      </div>
    </figure>
  );
}
