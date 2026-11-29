// Cartão "Brasil no mundial": quantos brasileiros estão no top 10, 100, 500 e 1000 do ranking
// mundial de cada jogo, com os mesmos números da página Mundial (lib/mundial.ts), e quem são: todos do
// top 10 e do top 100 e os 3 melhores do top 500, pela posição mundial. Jogo sem posição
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
import { JOGOS, buscarJogo } from "./jogos";
import { mundialDoJogo, type MundialDoJogo } from "./mundial";
import type { Jogo } from "./tipos";

/** Desenha uma vez o fundo verde do cartão em cada formato. */
export async function prepararCamadasMundial() {
  await Promise.all(FORMATOS.map((f) => prepararCamada(chaveFundo(GERAL, f.largura, f.altura), f.largura, f.altura, () => svgFundoJogo(GERAL, f.largura, f.altura))));
}

function dadosMundial() {
  // Todos os brasileiros com posição mundial (não só os 25 da tabela), para listar o top 100 inteiro.
  const todos = JOGOS.map((j) => mundialDoJogo(j.id, 1000));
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
    borderRadius: 22 * s,
    border: `${1.5 * s}px solid rgba(255,255,255,0.14)`,
    borderTopWidth: 6 * s,
    borderTopColor: jogo.cor,
    backgroundColor: "rgba(4,10,7,0.62)",
    backgroundImage: `linear-gradient(180deg, ${rgba(jogo.cor, 0.16)} 0%, ${rgba(jogo.cor, 0)} 55%)`,
  } as const;
}

/** Máximo de nomes por faixa: todos no top 10 e no top 100, até 3 no top 500, nenhum no top 1000. */
const NOMES_POR_FAIXA: Record<number, number> = { 10: 99, 100: 99, 500: 3, 1000: 0 };

interface Faixa {
  ate: number;
  total: number;
  /** Brasileiros que entram nesta faixa e não na anterior (top 100 = do 11º ao 100º), pela posição mundial. */
  nomes: { nick: string; mundial: number }[];
}

/** As quatro faixas do jogo, com os nomes de cada uma sem repetir os da faixa anterior. */
function faixasComNomes(m: MundialDoJogo): Faixa[] {
  return m.faixas.map((f, i) => {
    const de = i === 0 ? 0 : m.faixas[i - 1].ate;
    const nomes = m.linhas
      .filter((x) => x.mundial > de && x.mundial <= f.ate)
      .slice(0, NOMES_POR_FAIXA[f.ate] ?? 0)
      .map((x) => ({ nick: x.linha.nick, mundial: x.mundial }));
    return { ate: f.ate, total: f.total, nomes };
  });
}

/** Tamanho de fonte para o nick caber na largura (Inter, ~0,52 em por letra). */
function caberNick(texto: string, largura: number, base: number) {
  return Math.max(base * 0.6, Math.min(base, Math.floor(largura / (texto.length * 0.52))));
}

function Numero({ total, tamanho, jogo }: { total: number; tamanho: number; jogo: Jogo }) {
  return (
    <div
      style={{
        display: "flex",
        fontFamily: "Barlow",
        fontSize: tamanho,
        lineHeight: 1,
        color: total > 0 ? "#ffffff" : rgba("#ffffff", 0.35),
        textShadow: total > 0 ? `0 0 ${tamanho * 0.35}px ${rgba(misturar(jogo.cor, "#ffffff", 0.25), 0.7)}` : "none",
      }}
    >
      {String(total)}
    </div>
  );
}

/** Lista "#3 Mosca_" de uma faixa. */
function Nomes({ nomes, jogo, s, largura }: { nomes: Faixa["nomes"]; jogo: Jogo; s: number; largura: number }) {
  if (!nomes.length) return null;
  const corPos = misturar(jogo.cor, "#ffffff", 0.45);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 3 * s, marginTop: 6 * s }}>
      {nomes.map((n) => {
        const pos = `#${n.mundial}`;
        const larguraPos = 48 * s;
        return (
          <div key={`${n.mundial}-${n.nick}`} style={{ display: "flex", alignItems: "center", height: 20 * s }}>
            <div style={{ display: "flex", width: larguraPos, fontFamily: "Barlow", fontSize: 19 * s, color: corPos, letterSpacing: 0.5 }}>{pos}</div>
            <div style={{ display: "flex", fontSize: caberNick(n.nick, largura - larguraPos, 17 * s), fontWeight: 600, color: "#ffffff", whiteSpace: "nowrap" }}>
              {n.nick}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Linha de um jogo (feed e stories): selo e top 1000 à esquerda; top 10, 100 e 500 em colunas, com os nomes embaixo. */
function PainelLinha({ m, jogo, s, numero, largura }: { m: MundialDoJogo; jogo: Jogo; s: number; numero: number; largura: number }) {
  const faixas = faixasComNomes(m);
  const comNomes = faixas.filter((f) => (NOMES_POR_FAIXA[f.ate] ?? 0) > 0);
  const semNomes = faixas.filter((f) => (NOMES_POR_FAIXA[f.ate] ?? 0) === 0);
  const pad = 22 * s;
  const lateral = 128 * s;
  const vao = 18 * s;
  const w = Math.floor((largura - 2 * pad - lateral - vao * comNomes.length) / Math.max(1, comNomes.length));
  return (
    <div style={{ ...estiloPainel(jogo, s), alignItems: "flex-start", padding: `${14 * s}px ${pad}px` }}>
      <div style={{ display: "flex", flexDirection: "column", width: lateral, gap: 8 * s, paddingTop: 2 * s }}>
        <div style={{ display: "flex" }}>
          <SeloJogo jogo={jogo} s={s * 0.8} />
        </div>
        {semNomes.map((f) => (
          <div key={f.ate} style={{ display: "flex", alignItems: "baseline", gap: 8 * s }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 18 * s, letterSpacing: 1.5 * s, color: CLARO }}>{`TOP ${f.ate}`}</div>
            <Numero total={f.total} tamanho={numero * 0.8} jogo={jogo} />
          </div>
        ))}
      </div>
      {comNomes.map((f) => (
        <div key={f.ate} style={{ display: "flex", flexDirection: "column", width: w, marginLeft: vao }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 * s }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 20 * s, letterSpacing: 1.5 * s, color: CLARO }}>{`TOP ${f.ate}`}</div>
            <Numero total={f.total} tamanho={numero} jogo={jogo} />
          </div>
          <Nomes nomes={f.nomes} jogo={jogo} s={s} largura={w} />
        </div>
      ))}
    </div>
  );
}

/** Coluna de um jogo (horizontal): selo em cima e as quatro faixas empilhadas, com os nomes embaixo. */
function PainelColuna({ m, jogo, s, numero, largura }: { m: MundialDoJogo; jogo: Jogo; s: number; numero: number; largura: number }) {
  const faixas = faixasComNomes(m);
  const pad = 24 * s;
  return (
    <div style={{ ...estiloPainel(jogo, s), flexDirection: "column", width: largura, padding: `${18 * s}px ${pad}px` }}>
      <div style={{ display: "flex", marginBottom: 6 * s }}>
        <SeloJogo jogo={jogo} s={s * 0.9} />
      </div>
      {faixas.map((f) => (
        <div key={f.ate} style={{ display: "flex", flexDirection: "column", borderTop: `${1.5 * s}px solid rgba(255,255,255,0.1)`, padding: `${8 * s}px 0 ${6 * s}px` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", fontFamily: "Barlow", fontSize: 24 * s, letterSpacing: 2 * s, color: CLARO }}>{`TOP ${f.ate}`}</div>
            <Numero total={f.total} tamanho={numero} jogo={jogo} />
          </div>
          <Nomes nomes={f.nomes} jogo={jogo} s={s * 1.1} largura={largura - 2 * pad} />
        </div>
      ))}
    </div>
  );
}

const DISPOSICAO: Record<FormatoCartao, { s: number; sp: number; px: number; padding: string; titulo: number; numero: number; vao: number; sub: number }> = {
  feed: { s: 1, sp: 1, px: 60, padding: "50px 60px 36px", titulo: 60, numero: 38, vao: 12, sub: 22 },
  stories: { s: 1.25, sp: 1.36, px: 64, padding: "130px 64px 110px", titulo: 112, numero: 50, vao: 22, sub: 27 },
  horizontal: { s: 1.1, sp: 1, px: 80, padding: "56px 80px 44px", titulo: 80, numero: 44, vao: 24, sub: 24 },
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
  const util = dim.largura - 2 * D.px;
  const { com, sem, data, fontes } = dadosMundial();
  const horizontal = formato === "horizontal";
  const nota = notaFora(sem);
  const titulo =
    formato === "stories" ? (
      <div style={{ display: "flex", flexDirection: "column", margin: `${18 * s}px 0 ${8 * s}px` }}>
        {tituloCartao("Brasileiros", D.titulo, GERAL, "0")}
        {tituloCartao("nos tops", D.titulo, GERAL, "0")}
        {tituloCartao("mundiais", D.titulo, GERAL, "0")}
      </div>
    ) : (
      tituloCartao("Brasileiros nos tops mundiais", D.titulo, GERAL, `${12 * s}px 0 ${8 * s}px`)
    );
  const sub = (
    <div style={{ display: "flex", fontSize: D.sub, color: CLARO, lineHeight: 1.3, marginBottom: (horizontal ? 20 : 14) * s }}>
      Quantos brasileiros estão em cada faixa do ranking mundial, e quem são
    </div>
  );
  const larguraColuna = Math.floor((util - D.vao * (com.length - 1)) / Math.max(1, com.length));
  return (
    <Moldura jogo={GERAL} largura={dim.largura} altura={dim.altura} padding={D.padding} s={s} rodapeDireita={rodape(fontes, data)}>
      <Cabecalho s={s} />
      {titulo}
      {sub}
      {com.length ? (
        <div style={{ display: "flex", flexDirection: horizontal ? "row" : "column", flex: 1, gap: D.vao, justifyContent: horizontal ? "flex-start" : "center", alignItems: horizontal ? "stretch" : "stretch" }}>
          {com.map(({ m, jogo }) =>
            horizontal ? (
              <PainelColuna key={jogo.id} m={m} jogo={jogo} s={D.sp} numero={D.numero} largura={larguraColuna} />
            ) : (
              <PainelLinha key={jogo.id} m={m} jogo={jogo} s={D.sp} numero={D.numero} largura={util} />
            ),
          )}
        </div>
      ) : (
        <div style={{ display: "flex", flex: 1, alignItems: "center", fontFamily: "Barlow", fontSize: 80 * s }}>Sem dados ainda</div>
      )}
      {nota ? (
        <div style={{ display: "flex", fontSize: 20 * s, color: rgba("#ffffff", 0.62), marginTop: 14 * s, lineHeight: 1.3 }}>{nota}</div>
      ) : null}
    </Moldura>
  );
}

export function legendaMundial(): string {
  const { com, sem, data, fontes } = dadosMundial();
  if (!com.length) return "";
  const linhas = com.map(({ m, jogo }) => {
    const faixas = faixasComNomes(m);
    const contagem = faixas.map((f) => `${f.total} no top ${f.ate}`).join(", ");
    const nomes = faixas
      .filter((f) => f.nomes.length)
      .map((f) => `Top ${f.ate}${f.ate === 500 && f.nomes.length < f.total - (faixas[1]?.total ?? 0) ? " (os 3 melhores)" : ""}: ${f.nomes.map((n) => `${n.nick} #${n.mundial}`).join(", ")}`)
      .join("; ");
    return `${jogo.sigla}: ${contagem}.${nomes ? ` ${nomes}.` : ""}`;
  });
  const partes = [`Brasileiros nos tops mundiais${data ? ` (${diaMes(data)})` : ""}: quantos brasileiros estão em cada faixa do ranking mundial, e quem são.`, ...linhas];
  const nota = notaFora(sem);
  if (nota) partes.push(nota);
  partes.push(`${rodape(fontes, data)}.`);
  return partes.join("\n");
}
