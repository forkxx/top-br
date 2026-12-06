import type { CSSProperties } from "react";
import { tierDaCarta } from "@/lib/carta";
import { taxaVitoria } from "@/lib/formato";
import { MARCA_CARTAO } from "@/lib/marca";
import { LogoIcone } from "./LogoIcone";
import type { EntradaRanking, Jogo } from "@/lib/tipos";
import { corDaFaccao, racaAvatar } from "@/lib/faccoes";
import { arquivoFaccao } from "@/lib/icones-faccao";
import { Avatar } from "./Avatar";
import { ChipJogo } from "./ChipJogo";
import { Contador } from "./Contador";
import { IconeRaca } from "./SeloFaccao";

/** Carta colecionável do jogador no perfil. A mesma carta sai em PNG no estúdio de cartões. */
export function CartaJogador({
  jogo,
  nick,
  fotoUrl,
  faccao,
  corFaccao,
  atual,
  variacao24h = null,
  faccaoRetrato = "",
}: {
  jogo: Jogo;
  nick: string;
  fotoUrl: string | null;
  faccao: string;
  corFaccao: string;
  atual: EntradaRanking;
  /** ELO ganho ou perdido em 24 h; null quando não há coleta para comparar (o selo some). */
  variacao24h?: number | null;
  /** Raça, civilização ou deus principal (mesmo nos jogos que não mostram facção): vai no retrato sem foto. */
  faccaoRetrato?: string;
}) {
  // Sem foto: ícone da raça (WC3 e SC2) ou brasão da civilização (AoE2 e AoE4) sobre a cor da facção, no lugar do "?";
  // sem imagem (deuses do AoM ou civilização nova), vai o nome.
  const retratoFaccao = !fotoUrl && faccaoRetrato ? faccaoRetrato : "";
  const iconeNoRetrato = !!retratoFaccao && !!arquivoFaccao(jogo.id, retratoFaccao);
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
    <figure className={`carta carta-${tier.id}`} style={estilo} aria-label={`Carta de ${nick}, #${atual.posicaoBR} do Brasil`}>
      <div className="carta-in">
        <div className="carta-topo">
          <span className="carta-pos" title={tier.nome ? `Moldura ${tier.nome.toLowerCase()}` : undefined}>
            #{atual.posicaoBR}
            <BandeiraBR />
          </span>
          <ChipJogo jogo={jogo} comCor />
        </div>
        <div className="carta-retrato">
          {retratoFaccao ? (
            <span
              className={`carta-sem-foto${iconeNoRetrato ? "" : " carta-sem-foto-nome"}`}
              style={{ "--cf": corDaFaccao(jogo.id, retratoFaccao) } as CSSProperties}
              title={`${nick} (${retratoFaccao})`}
            >
              {iconeNoRetrato ? <Avatar nome={nick} tamanho={150} className="carta-avatar" raca={{ jogoId: jogo.id, nome: retratoFaccao }} /> : <b>{retratoFaccao}</b>}
            </span>
          ) : (
            <Avatar nome={nick} fotoUrl={fotoUrl} tamanho={150} className="carta-avatar" raca={racaAvatar(jogo.id, { faccao, fotoUrl })} />
          )}
        </div>
        <figcaption className="carta-nick">
          {faccao && !iconeNoRetrato && !racaAvatar(jogo.id, { faccao, fotoUrl }) ? <IconeRaca jogoId={jogo.id} nome={faccao} cor={corFaccao} rotulo={jogo.rotuloFaccao} /> : null}
          <span>{nick}</span>
        </figcaption>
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
