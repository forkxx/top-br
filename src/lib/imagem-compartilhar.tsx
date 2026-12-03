import { uriHexagonos, VERDE_MARCA } from "./fundo-hex";
import { LogoMarca } from "./cartoes-desenho";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { JOGOS } from "./jogos";
import { IMAGEM_COMPARTILHAR, SITE_URL } from "./compartilhar";
import type { Jogo } from "./tipos";

// Imagens de compartilhamento (1200 × 630) desenhadas no build pelo mesmo Satori dos cartões: a geral
// (site.png) e uma por jogo, no fundo de hexágonos dos cartões. Sem dados de jogadores, para a prévia
// do link não ficar velha no cache das redes (WhatsApp e Facebook guardam a imagem por dias).

const { largura: W, altura: H } = IMAGEM_COMPARTILHAR;
const OURO = "#f2c94c";
const CLARO = "#cfe8d9";
const ENDERECO = SITE_URL.replace(/^https?:\/\//, "");

function Fundo({ cor }: { cor: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
    <img src={uriHexagonos(cor, W, H)} width={W} height={H} alt="" style={{ position: "absolute", top: 0, left: 0 }} />
  );
}

/** Faixa verde e amarela no pé da imagem, com o endereço do site. */
function Rodape({ cor }: { cor: string }) {
  return (
    <div style={{ position: "absolute", left: 0, bottom: 0, width: W, display: "flex", flexDirection: "column" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "0 64px 22px",
          fontFamily: "Inter",
          fontWeight: 500,
          fontSize: 24,
          color: CLARO,
        }}
      >
        <span>Ranking BR · 24 h · 7 dias · 30 dias</span>
        <span style={{ color: "#ffffff", fontWeight: 700 }}>{ENDERECO}</span>
      </div>
      <div style={{ display: "flex", height: 10 }}>
        <div style={{ display: "flex", flex: 3, background: cor }} />
        <div style={{ display: "flex", flex: 1, background: OURO }} />
      </div>
    </div>
  );
}

function Marca({ tamanho }: { tamanho: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: tamanho * 0.22 }}>
      <LogoMarca tamanho={tamanho} />
      <div style={{ display: "flex", fontFamily: "Barlow", fontWeight: 700, fontSize: tamanho * 0.92, lineHeight: 1, letterSpacing: 1 }}>
        <span style={{ color: "#ffffff" }}>TOP</span>
        <span style={{ color: OURO, marginLeft: tamanho * 0.18 }}>BR</span>
      </div>
    </div>
  );
}

function IconeJogo({ jogo, tamanho }: { jogo: Jogo; tamanho: number }) {
  const icone = iconeJogoCartao(jogo.id);
  return (
    <div
      style={{
        display: "flex",
        width: tamanho,
        height: tamanho,
        borderRadius: tamanho * 0.22,
        overflow: "hidden",
        border: `3px solid ${jogo.cor}`,
        background: jogo.cor,
        boxShadow: "0 8px 24px rgba(0,0,0,0.55)",
      }}
    >
      {icone ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
        <img src={icone} width={tamanho} height={tamanho} alt="" style={{ objectFit: "cover" }} />
      ) : null}
    </div>
  );
}

/** Imagem geral do site: marca grande, frase e os ícones dos jogos. */
export function elementoCompartilharSite() {
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H, background: "#05090a" }}>
      <Fundo cor={VERDE_MARCA} />
      <div style={{ display: "flex", flexDirection: "column", position: "absolute", top: 70, left: 64, right: 64 }}>
        <Marca tamanho={150} />
        <div style={{ display: "flex", marginTop: 34, fontFamily: "Barlow", fontWeight: 700, fontSize: 66, color: "#ffffff", lineHeight: 1.05 }}>
          OS MELHORES BRASILEIROS DO RTS
        </div>
        <div style={{ display: "flex", marginTop: 14, fontFamily: "Inter", fontWeight: 500, fontSize: 28, color: CLARO, lineHeight: 1.35, maxWidth: 1000 }}>
          Quem subiu, quem caiu e a variação de ELO/MMR de cada jogador.
        </div>
        <div style={{ display: "flex", gap: 22, marginTop: 34 }}>
          {JOGOS.map((j) => (
            <IconeJogo key={j.id} jogo={j} tamanho={92} />
          ))}
        </div>
      </div>
      <Rodape cor={VERDE_MARCA} />
    </div>
  );
}

/** Imagem de um jogo: fundo na cor do jogo, ícone grande e "RANKING BR" com o nome do jogo. */
export function elementoCompartilharJogo(jogo: Jogo) {
  const nome = jogo.nome.toUpperCase();
  return (
    <div style={{ display: "flex", position: "relative", width: W, height: H, background: "#05090a" }}>
      <Fundo cor={jogo.cor} />
      <div style={{ display: "flex", position: "absolute", top: 56, left: 64 }}>
        <Marca tamanho={64} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 52, position: "absolute", top: 178, left: 64, right: 64 }}>
        <IconeJogo jogo={jogo} tamanho={250} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", fontFamily: "Barlow", fontWeight: 700, fontSize: 40, color: OURO, letterSpacing: 4 }}>
            RANKING BR
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: "Barlow",
              fontWeight: 700,
              fontSize: nome.length > 14 ? 96 : 112,
              color: "#ffffff",
              lineHeight: 1,
              marginTop: 6,
            }}
          >
            {nome}
          </div>
          <div style={{ display: "flex", marginTop: 20, fontFamily: "Inter", fontWeight: 500, fontSize: 28, color: CLARO }}>
            {`${jogo.modo} · ${jogo.rating}`}
          </div>
          <div style={{ display: "flex", marginTop: 6, fontFamily: "Inter", fontWeight: 500, fontSize: 24, color: CLARO, opacity: 0.8 }}>
            {`Dados: ${jogo.fonte}`}
          </div>
        </div>
      </div>
      <Rodape cor={jogo.cor} />
    </div>
  );
}
