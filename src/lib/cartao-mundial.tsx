// Cartão "Brasil no mundial": quantos brasileiros estão no top 10, 100, 500 e 1000 do ranking
// mundial de cada jogo, com os mesmos números da página Mundial (lib/mundial.ts). Jogo sem posição
// mundial na fonte (hoje o SC2) fica de fora, com a nota da página. Desenhado pelo ImageResponse
// (Satori): só flexbox e estilos inline. Sai em stories 9:16, feed 1:1 e horizontal 16:9.

import type { ReactElement } from "react";
import { AMARELO, CLARO, LogoMarca, Moldura, chaveFundo, prepararCamada, rgba, svgFundoJogo, tituloCartao } from "./cartoes";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { GERAL } from "./cartoes-variacao";
import { misturar } from "./carta";
import { fonteDoJogo } from "./dados";
import { diaMes } from "./formato";
import { iconeJogoCartao } from "./icones-jogo-cartao";
import { buscarJogo } from "./jogos";
import { mundialGeral, type MundialDoJogo } from "./mundial";
import type { Jogo } from "./tipos";

/** Desenha uma vez o fundo verde do cartão em cada formato. */
export async function prepararCamadasMundial() {
  await Promise.all(FORMATOS.map((f) => prepararCamada(chaveFundo(GERAL, f.largura, f.altura), f.largura, f.altura, () => svgFundoJogo(GERAL, f.largura, f.altura))));
}

function dadosMundial() {
  const todos = mundialGeral();
  const com = todos.filter((m) => m.temPosicao).map((m) => ({ m, jogo: buscarJogo(m.jogoId)! }));
  const sem = todos.filter((m) => !m.temPosicao).map((m) => ({ m, jogo: buscarJogo(m.jogoId)! }));
  const datas = com.map(({ m }) => m.coletadoEm).filter((d): d is string => !!d).map((d) => new Date(d).getTime());
  const data = datas.length ? new Date(Math.max(...datas)) : null;
  const fontes = [...new Set(com.map(({ jogo }) => fonteDoJogo(jogo.id) ?? jogo.fonte))];
  return { com, sem, data, fontes };
}

function rodape(fontes: string[], data: Date | null) {
  return fontes.length ? `Dados: ${fontes.join(", ")}${data ? ` · ${diaMes(data)}` : ""}` : "";
}

/** "StarCraft II fica de fora: a CBSC2 não informa a posição mundial." */
function notaFora(sem: { jogo: Jogo }[]) {
  if (!sem.length) return "";
  const nomes = sem.map(({ jogo }) => jogo.nome).join(", ");
  const sc2 = sem.length === 1 && sem[0].jogo.id === "sc2";
  return sc2
    ? `${nomes} fica de fora: a ladder da CBSC2 não informa a posição mundial.`
    : `${nomes} ${sem.length > 1 ? "ficam" : "fica"} de fora: a fonte não informa a posição mundial.`;
}

/** Selo do jogo: ícone e sigla sobre a cor do jogo, como na página Mundial. */
function SeloJogo({ jogo, s }: { jogo: Jogo; s: number }) {
  const icone = iconeJogoCartao(jogo.id);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10 * s,
        height: 54 * s,
        padding: `0 ${18 * s}px 0 ${8 * s}px`,
        borderRadius: 14 * s,
        background: `linear-gradient(160deg, ${misturar(jogo.cor, "#ffffff", 0.18)}, ${jogo.cor})`,
        color: jogo.corTexto,
        fontFamily: "Barlow",
        fontSize: 32 * s,
        letterSpacing: 1,
        boxShadow: `0 0 ${24 * s}px ${rgba(jogo.cor, 0.45)}`,
      }}
    >
      {icone ? (
        // eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página
        <img src={icone} width={42 * s} height={42 * s} alt="" style={{ width: 42 * s, height: 42 * s }} />
      ) : null}
      {jogo.sigla.toUpperCase()}
    </div>
  );
}

/** Painel de um jogo: borda superior na cor do jogo e fundo escuro translúcido. */
function estiloPainel(jogo: Jogo, s: number) {
  return {
    display: "flex",
    borderRadius: 24 * s,
    border: `${1.5 * s}px solid rgba(255,255,255,0.14)`,
    borderTopWidth: 7 * s,
    borderTopColor: jogo.cor,
    backgroundColor: "rgba(4,10,7,0.62)",
    backgroundImage: `linear-gradient(180deg, ${rgba(jogo.cor, 0.16)} 0%, ${rgba(jogo.cor, 0)} 55%)`,
  } as const;
}

/** Um número da faixa: rótulo "TOP 100" e o total grande (zero fica apagado). */
function Faixa({ ate, total, s, numero, jogo }: { ate: number; total: number; s: number; numero: number; jogo: Jogo }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 24 * s, letterSpacing: 2 * s, color: CLARO }}>{`TOP ${ate}`}</div>
      <div
        style={{
          display: "flex",
          fontFamily: "Barlow",
          fontSize: numero,
          lineHeight: 1,
          marginTop: 4 * s,
          color: total > 0 ? "#ffffff" : rgba("#ffffff", 0.35),
          textShadow: total > 0 ? `0 0 ${numero * 0.35}px ${rgba(misturar(jogo.cor, "#ffffff", 0.25), 0.7)}` : "none",
        }}
      >
        {String(total)}
      </div>
    </div>
  );
}

/** Linha de um jogo (feed e stories): selo em cima e as quatro faixas lado a lado. */
function PainelLinha({ m, jogo, s, numero }: { m: MundialDoJogo; jogo: Jogo; s: number; numero: number }) {
  return (
    <div style={{ ...estiloPainel(jogo, s), flexDirection: "column", flex: 1, justifyContent: "center", padding: `${24 * s}px ${28 * s}px ${14 * s}px` }}>
      <div style={{ display: "flex" }}>
        <SeloJogo jogo={jogo} s={s * 0.85} />
      </div>
      <div style={{ display: "flex", marginTop: 12 * s }}>
        {m.faixas.map((f) => (
          <Faixa key={f.ate} ate={f.ate} total={f.total} s={s} numero={numero} jogo={jogo} />
        ))}
      </div>
    </div>
  );
}

/** Coluna de um jogo (horizontal): selo em cima e as quatro faixas empilhadas. */
function PainelColuna({ m, jogo, s, numero }: { m: MundialDoJogo; jogo: Jogo; s: number; numero: number }) {
  return (
    <div style={{ ...estiloPainel(jogo, s), flexDirection: "column", flex: 1, padding: `${22 * s}px ${26 * s}px` }}>
      <div style={{ display: "flex" }}>
        <SeloJogo jogo={jogo} s={s} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-around", marginTop: 10 * s }}>
        {m.faixas.map((f) => (
          <div
            key={f.ate}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: f.ate === m.faixas[0].ate ? "none" : `${1.5 * s}px solid rgba(255,255,255,0.1)`,
              paddingTop: 6 * s,
            }}
          >
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 26 * s, letterSpacing: 2 * s, color: CLARO }}>{`TOP ${f.ate}`}</div>
            <div
              style={{
                display: "flex",
                fontFamily: "Barlow",
                fontSize: numero,
                lineHeight: 1,
                color: f.total > 0 ? "#ffffff" : rgba("#ffffff", 0.35),
                textShadow: f.total > 0 ? `0 0 ${numero * 0.35}px ${rgba(misturar(jogo.cor, "#ffffff", 0.25), 0.7)}` : "none",
              }}
            >
              {String(f.total)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const DISPOSICAO: Record<FormatoCartao, { s: number; padding: string; titulo: number; numero: number; vao: number; sub: number }> = {
  feed: { s: 1, padding: "56px 64px 40px", titulo: 70, numero: 66, vao: 16, sub: 24 },
  stories: { s: 1.25, padding: "130px 72px 110px", titulo: 112, numero: 104, vao: 30, sub: 29 },
  horizontal: { s: 1.1, padding: "64px 88px 48px", titulo: 96, numero: 78, vao: 28, sub: 28 },
};

/** Cabeçalho: chevron do site e "TOP BR · RANKING MUNDIAL". */
function Cabecalho({ s }: { s: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 * s }}>
      <LogoMarca tamanho={44 * s} />
      <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 34 * s, color: AMARELO, letterSpacing: 1 }}>TOP BR · RANKING MUNDIAL</div>
    </div>
  );
}

export function elementoMundial(formato: FormatoCartao): ReactElement {
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const D = DISPOSICAO[formato];
  const { s } = D;
  const { com, sem, data, fontes } = dadosMundial();
  const horizontal = formato === "horizontal";
  const nota = notaFora(sem);
  const titulo = formato === "feed" ? (
    <div style={{ display: "flex", flexDirection: "column", margin: `${14 * s}px 0 ${6 * s}px` }}>
      {tituloCartao("Brasileiros nos", D.titulo, GERAL, "0")}
      {tituloCartao("tops mundiais", D.titulo, GERAL, "0")}
    </div>
  ) : formato === "stories" ? (
    <div style={{ display: "flex", flexDirection: "column", margin: `${18 * s}px 0 ${8 * s}px` }}>
      {tituloCartao("Brasileiros", D.titulo, GERAL, "0")}
      {tituloCartao("nos tops", D.titulo, GERAL, "0")}
      {tituloCartao("mundiais", D.titulo, GERAL, "0")}
    </div>
  ) : (
    tituloCartao("Brasileiros nos tops mundiais", D.titulo, GERAL, `${14 * s}px 0 ${6 * s}px`)
  );
  const sub = (
    <div style={{ display: "flex", fontSize: D.sub, color: CLARO, lineHeight: 1.3, marginBottom: (horizontal ? 26 : 18) * s }}>
      Quantos brasileiros estão em cada faixa do ranking mundial agora
    </div>
  );
  return (
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodape(fontes, data)}>
      <Cabecalho s={s} />
      {titulo}
      {sub}
      {com.length ? (
        <div style={{ display: "flex", flexDirection: horizontal ? "row" : "column", flex: 1, gap: D.vao }}>
          {com.map(({ m, jogo }) =>
            horizontal ? (
              <PainelColuna key={jogo.id} m={m} jogo={jogo} s={s} numero={D.numero} />
            ) : (
              <PainelLinha key={jogo.id} m={m} jogo={jogo} s={s} numero={D.numero} />
            ),
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flex: 1, alignItems: "center", fontFamily: "Barlow", fontSize: 80 * s }}>Sem dados ainda</div>
      )}
      {nota ? (
        <div style={{ display: "flex", fontSize: 21 * s, color: rgba("#ffffff", 0.62), marginTop: 16 * s, lineHeight: 1.3 }}>{nota}</div>
      ) : null}
    </Moldura>
  );
}

export function legendaMundial(): string {
  const { com, sem, data, fontes } = dadosMundial();
  if (!com.length) return "";
  const linhas = com.map(({ m, jogo }) => `${jogo.sigla}: ${m.faixas.map((f) => `${f.total} no top ${f.ate}`).join(", ")}`);
  const partes = [`Brasileiros nos tops mundiais${data ? ` (${diaMes(data)})` : ""}: quantos brasileiros estão em cada faixa do ranking mundial.`, ...linhas];
  const nota = notaFora(sem);
  if (nota) partes.push(nota);
  partes.push(`${rodape(fontes, data)}.`);
  return partes.join("\n");
}
