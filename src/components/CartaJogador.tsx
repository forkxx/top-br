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
  variacao24h = null,
}: {
  jogo: Jogo;
  nick: string;
  fotoUrl: string | null;
  uf: string;
  faccao: string;
  corFaccao: string;
  atual: EntradaRanking;
  /** ELO ganho ou perdido em 24 h; null quando não há coleta para comparar (o selo some). */
  variacao24h?: number | null;
}) {
  const tier = tierDaCarta(atual.posicaoBR, jogo.cor, jogo.corTexto);
  // Fontes sem vitórias e derrotas (SC2 pela CBSC2) gravam 0 e 0: mostra traço em vez de "0-0" e "0%".
  const temVD = atual.vitorias + atual.derrotas > 0;
  const taxa = temVD ? taxaVitoria(atual.vitorias, atual.derrotas) : 0;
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
          <span className="carta-pais">
            <BandeiraBR />
            Brasil{uf ? ` · ${uf}` : ""}
          </span>
        </div>
        <div className="carta-elo">
          <small>{jogo.rating}</small>
          <Contador valor={atual.elo} className="num" />
          {variacao24h !== null ? <SeloVariacao valor={variacao24h} /> : null}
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
            <dd>{temVD ? `${taxa}%` : "–"}</dd>
          </div>
        </dl>
        {temVD ? (
          <div className="carta-barra" role="img" aria-label={`${atual.vitorias} vitórias e ${atual.derrotas} derrotas`}>
            <span style={{ width: `${(atual.vitorias / (atual.vitorias + atual.derrotas)) * 100}%` }} />
          </div>
        ) : null}
        <div className="carta-marca">
          <LogoIcone />
          {MARCA_CARTAO}
        </div>
      </div>
    </figure>
  );
}

/** Selo ao lado do ELO com a variação em 24 h: ▲ verde, ▼ vermelho ou ±0. */
function SeloVariacao({ valor }: { valor: number }) {
  const classe = valor > 0 ? "sobe" : valor < 0 ? "cai" : "igual";
  const texto = valor > 0 ? `▲ ${valor}` : valor < 0 ? `▼ ${-valor}` : "±0";
  return (
    <span className={`carta-var carta-var-${classe}`} title="Variação nas últimas 24 horas">
      {texto} <em>em 24h</em>
    </span>
  );
}

/** Bandeira do Brasil, no mesmo desenho dos cartões em PNG. */
function BandeiraBR() {
  return (
    <svg className="carta-bandeira" viewBox="0 0 100 70" aria-hidden="true">
      <rect width="100" height="70" rx="9" fill="#009c3b" />
      <path d="M50 7 L93 35 L50 63 L7 35 Z" fill="#ffdf00" />
      <circle cx="50" cy="35" r="16" fill="#002776" />
      <path d="M34.6 31.5 Q50 27 65.6 37.5 L65 40 Q50 30 34.2 34.2 Z" fill="#ffffff" />
    </svg>
  );
}
