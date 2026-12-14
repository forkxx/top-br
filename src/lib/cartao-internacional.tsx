// Cartão "Top 15 internacional": o top 15 do ranking mundial de cada jogo, de qualquer país, com a
// bandeira de cada jogador. Mesmo desenho do cartão do top 15 brasileiro (cartaoTop): pódio do
// top 3 e lista do 4º ao 15º, com a bandeira no lugar da seta de variação. Os dados vêm de
// dados/mundial/<jogo>.json (coleta); sem país na fonte, o jogador sai sem bandeira.
// Os textos deste cartão e da legenda são em inglês, para o público internacional (pedido do Max).

import { AMARELO, ESCURO, cartaoSemDados, cartaoTop, paraCartao } from "./cartoes";
import { recursos } from "./recursos-cartao";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { nomeDoPais, topoMundial } from "./internacional";
import { buscarJogo } from "./jogos";
import type { JogoId, LinhaRanking } from "./tipos";

const ROTULO_CABECA = "WORLD RANKING";

// Horários do internacional em UTC (pedido do Max), formatados com timeZone fixo para não depender do fuso da máquina.
const dataEn = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const dataHoraEn = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });
/** "Nov 29" */
const diaMesEn = (iso: string) => dataEn.format(new Date(iso));

/** Nome da fonte em inglês. */
function fonteEn(fonte: string) {
  return fonte.replace("API da World's Edge", "World's Edge API");
}

/** As contas do top mundial no formato das linhas do ranking, para reaproveitar o desenho do top 15. */
export function linhasInternacionais(jogoId: JogoId): (LinhaRanking & { pais: string | null })[] {
  const t = topoMundial(jogoId);
  if (!t) return [];
  return t.entradas.slice(0, 15).map((e, i) => {
    const id = `mundo:${jogoId}:${e.idExterno}`;
    // Numeração 1 a 15 depois da exclusão (contas extras da mesma pessoa saem), como na animação.
    const pos = i + 1;
    // paraCartao tira do nick os caracteres que as fontes dos cartões não desenham.
    const linha = paraCartao({
      conta: { id, jogadorId: id, jogoId, idExterno: e.idExterno, idPerfil: e.idPerfil ?? null, nickNoJogo: e.nick, faccaoPrincipal: e.faccao ?? "" },
      jogador: { id, slug: "", nick: e.nick, pais: "BR", uf: "", fotoUrl: e.avatar, verificado: false },
      atual: { contaId: id, posicaoBR: pos, posicaoMundial: pos, elo: e.elo, vitorias: e.vitorias, derrotas: e.derrotas },
      variacaoPosicao: 0,
      variacaoElo: 0,
      novo: false,
      semHistorico: true,
      posicaoAnterior: null,
    });
    // Nick todo em letras que as fontes não desenham (coreano, chinês): no cartão em inglês, "Player".
    if (linha.conta.nickNoJogo === "Jogador" && e.nick !== "Jogador") {
      linha.conta.nickNoJogo = linha.jogador.nick = "Player";
    }
    return { ...linha, pais: e.pais };
  });
}

/** Fotos do top mundial do jogo, para conferir antes de desenhar. */
export function fotosInternacionais(jogoId: JogoId) {
  return topoMundial(jogoId)?.entradas.map((e) => e.avatar) ?? [];
}

/** Bandeira do país (4:3), ou a sigla numa pílula se não houver desenho. Sem país, nada. */
export function Bandeira({ pais, tamanho }: { pais: string | null; tamanho: number }) {
  if (!pais) return null;
  const altura = Math.round(tamanho * 1.05);
  const largura = Math.round((altura * 4) / 3);
  const img = recursos().bandeira(pais);
  if (img) {
    // Acabamento igual ao da animação: cantos arredondados, sombra leve, brilho sutil em cima e contorno fino
    // (claro por fora, escuro por dentro) para bandeiras claras e escuras não sumirem no fundo.
    const raio = Math.max(3, altura * 0.16);
    return (
      <div
        style={{
          display: "flex",
          position: "relative",
          width: largura,
          height: altura,
          borderRadius: raio,
          overflow: "hidden",
          flexShrink: 0,
          boxShadow: `0 ${Math.round(altura * 0.08)}px ${Math.round(altura * 0.3)}px rgba(0,0,0,0.45), 0 0 0 1.5px rgba(255,255,255,0.3)`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página */}
        <img src={img} width={largura} height={altura} alt="" style={{ width: largura, height: altura, objectFit: "cover" }} />
        <div
          style={{
            display: "flex",
            position: "absolute",
            top: 0,
            left: 0,
            width: largura,
            height: altura,
            borderRadius: raio,
            border: "1.5px solid rgba(0,0,0,0.28)",
            backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.12) 100%)",
          }}
        />
      </div>
    );
  }
  return (
    <div
      style={{
        display: "flex",
        background: AMARELO,
        color: ESCURO,
        fontFamily: "Inter, CJK",
        fontWeight: 700,
        fontSize: tamanho * 0.62,
        borderRadius: 6,
        padding: `2px ${tamanho * 0.2}px`,
      }}
    >
      {pais.toUpperCase()}
    </div>
  );
}

function rodape(jogoId: JogoId) {
  const t = topoMundial(jogoId);
  const jogo = buscarJogo(jogoId)!;
  const fonte = fonteEn(t?.fonte ?? jogo.fonte);
  return `Data: ${fonte}${t ? ` · ${dataHoraEn.format(new Date(t.coletadoEm))} UTC` : ""}`;
}

export function elementoInternacional({ jogoId, formato }: { jogoId: JogoId; formato: FormatoCartao }) {
  const jogo = buscarJogo(jogoId)!;
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const linhas = linhasInternacionais(jogoId);
  if (!linhas.length) return cartaoSemDados(jogo, dim.largura, dim.altura, { rotuloCabeca: ROTULO_CABECA, rodape: rodape(jogoId), texto: "No data yet" });
  const paises = new Map(linhas.map((l) => [l.conta.id, l.pais]));
  return cartaoTop(jogo, linhas, "7d", formato, {
    titulo: "World Top 15",
    rotuloCabeca: ROTULO_CABECA,
    direita: "INTERNATIONAL",
    rodape: rodape(jogoId),
    lado: (l, tamanho) => <Bandeira pais={paises.get(l.conta.id) ?? null} tamanho={tamanho} />,
  });
}

/** Legenda para copiar (em inglês): a lista com o país de cada um, e quantos países aparecem. */
export function legendaInternacional(jogoId: JogoId): string {
  const t = topoMundial(jogoId);
  const jogo = buscarJogo(jogoId)!;
  if (!t?.entradas.length) return "";
  const top = t.entradas.slice(0, 15);
  const linhas = top.map((e, i) => `${i + 1}. ${e.nick}${e.pais ? ` (${nomeDoPais(e.pais)})` : ""} · ${e.elo} ${jogo.rating}`);
  const contagem = new Map<string, number>();
  for (const e of top) if (e.pais) contagem.set(e.pais, (contagem.get(e.pais) ?? 0) + 1);
  const paises = [...contagem.entries()].sort((a, b) => b[1] - a[1]).map(([p, n]) => `${nomeDoPais(p)} ${n}`);
  const br = top.filter((e) => e.pais === "br").length;
  const partes = [`${jogo.nome} World Top 15 (${diaMesEn(t.coletadoEm)}).`, ...linhas];
  if (paises.length) partes.push(`Countries in the top 15: ${paises.join(", ")}.`);
  partes.push(br ? `Brazilians in the world top 15: ${br}.` : "No Brazilians in the world top 15 right now.");
  const semPais = top.length - top.filter((e) => e.pais).length;
  if (semPais) partes.push(`${semPais} without a country listed on the source.`);
  partes.push(`Data: ${fonteEn(t.fonte)}.`);
  return partes.join("\n");
}
