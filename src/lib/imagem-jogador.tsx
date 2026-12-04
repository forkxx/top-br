// Imagem de prévia do link de cada jogador (Open Graph, 1200 × 630): /cartoes/link/<slug>.png.
// Sai para quem está no top 100 brasileiro de algum jogo, com o jogo em que está mais bem colocado.
// Fica dentro de /cartoes para seguir a publicação em duas etapas (ver png-cartao.ts): na etapa
// rápida vale a imagem da publicação anterior. Quem não tem imagem própria usa a do jogo.

import "./recursos-servidor";
import { uriHexagonos } from "./fundo-hex";
import { IconeFaccaoCartao, LogoMarca, caber, nickDoCartao, rgba } from "./cartoes-desenho";
import { corDaFaccao } from "./faccoes";
import { arquivoFaccao } from "./icones-faccao";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { JOGOS } from "./jogos";
import { rankingDoJogo } from "./ranking";
import { recursos } from "./recursos-cartao";
import { IMAGEM_COMPARTILHAR, SITE_URL } from "./compartilhar";
import { taxaVitoria } from "./formato";
import type { Jogo, LinhaRanking } from "./tipos";

/** Até que posição do ranking brasileiro o jogador ganha imagem própria (top 100 = o ranking inteiro do site). */
export const TOP_IMAGEM_LINK = 100;

const { largura: W, altura: H } = IMAGEM_COMPARTILHAR;
const OURO = "#f2c94c";
const CLARO = "#cfe8d9";
const ENDERECO = SITE_URL.replace(/^https?:\/\//, "");

let melhores: Map<string, { jogo: Jogo; linha: LinhaRanking }> | null = null;

/** Melhor linha de cada jogador (menor posição no Brasil) entre os rankings em que está no top 100. Calculado uma vez por build. */
function mapaMelhores() {
  if (melhores) return melhores;
  melhores = new Map();
  for (const jogo of JOGOS) {
    for (const linha of rankingDoJogo(jogo.id, "7d")) {
      if (linha.atual.posicaoBR > TOP_IMAGEM_LINK) continue;
      const atual = melhores.get(linha.jogador.slug);
      if (!atual || linha.atual.posicaoBR < atual.linha.atual.posicaoBR) melhores.set(linha.jogador.slug, { jogo, linha });
    }
  }
  return melhores;
}

/** Melhor linha do jogador nos rankings, se estiver no top 100 de algum jogo. */
export function linhaDaImagemLink(slug: string): { jogo: Jogo; linha: LinhaRanking } | null {
  return mapaMelhores().get(slug) ?? null;
}

/** Slugs com imagem própria. */
export function slugsComImagemLink(): string[] {
  return [...mapaMelhores().keys()];
}

function Retrato({ jogo, linha, tamanho }: { jogo: Jogo; linha: LinhaRanking; tamanho: number }) {
  const foto = recursos().foto(linha.jogador.fotoUrl);
  const faccao = linha.conta.faccaoPrincipal || "";
  const comIcone = !!faccao && !!arquivoFaccao(jogo.id, faccao);
  const moldura = linha.atual.posicaoBR === 1 ? OURO : linha.atual.posicaoBR <= 3 ? "#d7dde3" : jogo.cor;
  return (
    <div style={{ display: "flex", width: tamanho + 20, height: tamanho + 20, padding: 10, borderRadius: 44, background: `linear-gradient(160deg, ${moldura}, ${rgba(moldura, 0.35)})`, boxShadow: `0 0 50px ${rgba(jogo.cor, 0.55)}` }}>
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
        <img src={foto} width={tamanho} height={tamanho} alt="" style={{ borderRadius: 34, objectFit: "cover" }} />
      ) : (
        <div
          style={{
            display: "flex",
            width: tamanho,
            height: tamanho,
            borderRadius: 34,
            alignItems: "center",
            justifyContent: "center",
            background: faccao ? `radial-gradient(circle at 50% 40%, ${rgba(corDaFaccao(jogo.id, faccao), 0.55)}, #0b1510 78%)` : "linear-gradient(180deg, #1b2b22, #0b1510)",
            color: faccao ? "#ffffff" : "#6f8579",
            fontFamily: "Barlow, CJK",
            fontSize: faccao && !comIcone ? caber(faccao, tamanho - 40, 70) : tamanho * 0.55,
            textAlign: "center",
          }}
        >
          {comIcone ? <IconeFaccaoCartao jogoId={jogo.id} faccao={faccao} tamanho={Math.round(tamanho * 0.62)} /> : faccao ? nickDoCartao(faccao).toUpperCase() : "?"}
        </div>
      )}
    </div>
  );
}

function Selo({ texto, destaque }: { texto: string; destaque?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Barlow, CJK",
        fontSize: 40,
        lineHeight: 1,
        padding: "10px 18px 8px",
        borderRadius: 12,
        background: destaque ? OURO : "rgba(255,255,255,0.12)",
        color: destaque ? "#2a1d00" : "#ffffff",
      }}
    >
      {texto}
    </div>
  );
}

export function elementoImagemJogador(jogo: Jogo, linha: LinhaRanking) {
  const a = linha.atual;
  // Só letras que a fonte dos cartões desenha (um caractere fora dela derruba o build).
  const nick = nickDoCartao(linha.conta.nickNoJogo);
  const icone = iconeJogoCartao(jogo.id);
  const temVD = a.vitorias + a.derrotas > 0;
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H, background: "#05090a", color: "#fff" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página */}
      <img src={uriHexagonos(jogo.cor, W, H)} width={W} height={H} alt="" style={{ position: "absolute", top: 0, left: 0 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 56, position: "absolute", top: 60, left: 64, right: 64, bottom: 100 }}>
        <Retrato jogo={jogo} linha={linha} tamanho={380} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <LogoMarca tamanho={44} />
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 34, letterSpacing: 3, color: CLARO }}>
              <span style={{ color: "#ffffff" }}>TOP</span>
              <span style={{ color: OURO, marginLeft: 8 }}>BR</span>
              <span style={{ marginLeft: 14 }}>· {jogo.nome.toUpperCase()}</span>
            </div>
          </div>
          <div style={{ display: "flex", fontFamily: "Barlow, CJK", fontSize: caber(nick, 640, 124), lineHeight: 1, marginTop: 18, textShadow: `0 0 30px ${rgba(jogo.cor, 0.7)}` }}>{nick}</div>
          <div style={{ display: "flex", gap: 14, marginTop: 26, flexWrap: "wrap" }}>
            <Selo texto={`#${a.posicaoBR} DO BRASIL`} destaque />
            <Selo texto={`${a.elo} ${jogo.rating}`} />
          </div>
          <div style={{ display: "flex", gap: 22, marginTop: 22, fontFamily: "Inter, CJK", fontWeight: 500, fontSize: 28, color: CLARO }}>
            {a.posicaoMundial ? <span>{`${jogo.posicaoMundialEstimada ? "~" : ""}#${a.posicaoMundial} no mundo`}</span> : null}
            {temVD ? <span>{`${taxaVitoria(a.vitorias, a.derrotas)}% de vitórias`}</span> : null}
          </div>
        </div>
        {icone ? (
          // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
          <img src={icone} width={96} height={96} alt="" style={{ position: "absolute", top: 0, right: 0, borderRadius: 22, border: `3px solid ${jogo.cor}` }} />
        ) : null}
      </div>
      <div style={{ position: "absolute", left: 0, bottom: 0, width: W, display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", justifyContent: "space-between", padding: "0 64px 22px", fontFamily: "Inter", fontWeight: 500, fontSize: 24, color: CLARO }}>
          <span>{`Dados: ${jogo.fonte}`}</span>
          <span style={{ color: "#ffffff", fontWeight: 700 }}>{ENDERECO}</span>
        </div>
        <div style={{ display: "flex", height: 10 }}>
          <div style={{ display: "flex", flex: 3, background: jogo.cor }} />
          <div style={{ display: "flex", flex: 1, background: OURO }} />
        </div>
      </div>
    </div>
  );
}
