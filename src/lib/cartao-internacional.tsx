// Cartão "Top 15 internacional": o top 15 do ranking mundial de cada jogo, de qualquer país, com a
// bandeira de cada jogador. Mesmo desenho do cartão do top 15 brasileiro (cartaoTop): pódio do
// top 3 e lista do 4º ao 15º, com a bandeira no lugar da seta de variação. Os dados vêm de
// dados/mundial/<jogo>.json (coleta); sem país na fonte, o jogador sai sem bandeira.

import { AMARELO, ESCURO, cartaoSemDados, cartaoTop, paraCartao } from "./cartoes";
import { recursos } from "./recursos-cartao";
import { FORMATOS, type FormatoCartao } from "./cartoes-config";
import { diaMes } from "./formato";
import { nomeDoPais, topoMundial } from "./internacional";
import { buscarJogo } from "./jogos";
import type { JogoId, LinhaRanking } from "./tipos";

const ROTULO_CABECA = "RANKING MUNDIAL";

/** As contas do top mundial no formato das linhas do ranking, para reaproveitar o desenho do top 15. */
export function linhasInternacionais(jogoId: JogoId): (LinhaRanking & { pais: string | null })[] {
  const t = topoMundial(jogoId);
  if (!t) return [];
  return t.entradas.slice(0, 15).map((e, i) => {
    const id = `mundo:${jogoId}:${e.idExterno}`;
    const pos = e.posicaoMundial ?? i + 1;
    // paraCartao tira do nick os caracteres que as fontes dos cartões não desenham.
    return {
      ...paraCartao({
        conta: { id, jogadorId: id, jogoId, idExterno: e.idExterno, idPerfil: e.idPerfil ?? null, nickNoJogo: e.nick, faccaoPrincipal: e.faccao ?? "" },
        jogador: { id, slug: "", nick: e.nick, pais: "BR", uf: "", fotoUrl: e.avatar, verificado: false },
        atual: { contaId: id, posicaoBR: pos, posicaoMundial: pos, elo: e.elo, vitorias: e.vitorias, derrotas: e.derrotas },
        variacaoPosicao: 0,
        variacaoElo: 0,
        novo: false,
        semHistorico: true,
        posicaoAnterior: null,
      }),
      pais: e.pais,
    };
  });
}

/** Fotos do top mundial do jogo, para conferir antes de desenhar. */
export function fotosInternacionais(jogoId: JogoId) {
  return topoMundial(jogoId)?.entradas.map((e) => e.avatar) ?? [];
}

/** Bandeira do país (4:3), ou a sigla numa pílula se não houver desenho. Sem país, nada. */
function Bandeira({ pais, tamanho }: { pais: string | null; tamanho: number }) {
  if (!pais) return null;
  const altura = Math.round(tamanho * 1.05);
  const largura = Math.round((altura * 4) / 3);
  const img = recursos().bandeira(pais);
  if (img) {
    return (
      <div style={{ display: "flex", width: largura, height: altura, borderRadius: Math.max(3, altura * 0.14), overflow: "hidden", border: "1.5px solid rgba(255,255,255,0.45)", flexShrink: 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- desenhado pelo Satori, não é página */}
        <img src={img} width={largura} height={altura} alt="" style={{ width: largura, height: altura, objectFit: "cover" }} />
      </div>
    );
  }
  return (
    <div
      style={{
        display: "flex",
        background: AMARELO,
        color: ESCURO,
        fontFamily: "Inter",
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
  const fonte = t?.fonte ?? jogo.fonte;
  return `Dados: ${fonte}${t ? ` · ${diaMes(new Date(t.coletadoEm))}` : ""}`;
}

export function elementoInternacional({ jogoId, formato }: { jogoId: JogoId; formato: FormatoCartao }) {
  const jogo = buscarJogo(jogoId)!;
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const linhas = linhasInternacionais(jogoId);
  if (!linhas.length) return cartaoSemDados(jogo, dim.largura, dim.altura, { rotuloCabeca: ROTULO_CABECA, rodape: rodape(jogoId) });
  const paises = new Map(linhas.map((l) => [l.conta.id, l.pais]));
  return cartaoTop(jogo, linhas, "7d", formato, {
    titulo: "Top 15 mundial",
    rotuloCabeca: ROTULO_CABECA,
    direita: "INTERNACIONAL",
    rodape: rodape(jogoId),
    lado: (l, tamanho) => <Bandeira pais={paises.get(l.conta.id) ?? null} tamanho={tamanho} />,
  });
}

/** Legenda para copiar: a lista com o país de cada um, e quantos países aparecem. */
export function legendaInternacional(jogoId: JogoId): string {
  const t = topoMundial(jogoId);
  const jogo = buscarJogo(jogoId)!;
  if (!t?.entradas.length) return "";
  const top = t.entradas.slice(0, 15);
  const linhas = top.map((e, i) => `${e.posicaoMundial ?? i + 1}. ${e.nick}${e.pais ? ` (${nomeDoPais(e.pais)})` : ""} · ${e.elo} ${jogo.rating}`);
  const contagem = new Map<string, number>();
  for (const e of top) if (e.pais) contagem.set(e.pais, (contagem.get(e.pais) ?? 0) + 1);
  const paises = [...contagem.entries()].sort((a, b) => b[1] - a[1]).map(([p, n]) => `${nomeDoPais(p)} ${n}`);
  const br = top.filter((e) => e.pais === "br").length;
  const partes = [`Top 15 mundial de ${jogo.nome} (${diaMes(new Date(t.coletadoEm))}).`, ...linhas];
  if (paises.length) partes.push(`Países no top 15: ${paises.join(", ")}.`);
  partes.push(br ? `Brasileiros no top 15 mundial: ${br}.` : "Nenhum brasileiro no top 15 mundial agora.");
  const semPais = top.length - top.filter((e) => e.pais).length;
  if (semPais) partes.push(`${semPais} sem país informado na fonte.`);
  partes.push(`Dados: ${t.fonte}.`);
  return partes.join("\n");
}
