import type { Metadata } from "next";
import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { EstudioCartoes, EsqueletoEstudio } from "@/components/EstudioCartoes";
import { MODELOS_GERAIS, MODELOS_RANKING, legendaCapa, legendaCartao } from "@/lib/cartoes";
import { legendaCapaPeriodo } from "@/lib/capa-periodo";
import { legendaAbertura } from "@/lib/capa-abertura";
import { legendaMundial } from "@/lib/cartao-mundial";
import { legendaTotal } from "@/lib/cartao-total";
import { legendaInternacional } from "@/lib/cartao-internacional";
import { legendaPontos } from "@/lib/cartao-pontos";
import { legendaPartidas, legendaVitorias, temVitorias } from "@/lib/cartao-vitorias";
import { legendaRelatorio } from "@/lib/cartao-relatorio";
import { TODOS, legendaVariacao } from "@/lib/cartoes-variacao";
import { JOGOS, PERIODOS } from "@/lib/jogos";
import { rankingDoJogo } from "@/lib/ranking";
import type { JogoId } from "@/lib/tipos";
import { todasAnimacoes, type DadosAnimacao } from "@/lib/animacao";
import { todasAnimacoesInternacionais } from "@/lib/animacao-internacional";

export const metadata: Metadata = { title: "Estúdio de cartões" };

export default function Page() {
  const legendas: Record<string, string> = { relatorio: legendaRelatorio(), abertura: legendaAbertura(), mundial: legendaMundial(), total: legendaTotal() };
  const jogadores = {} as Record<JogoId, { slug: string; nick: string; posicao: number }[]>;
  for (const j of JOGOS) {
    // Cartões de jogador saem para todo o ranking: gerados no navegador, com a legenda calculada lá.
    jogadores[j.id] = rankingDoJogo(j.id, "7d").map((l) => ({ slug: l.jogador.slug, nick: l.conta.nickNoJogo, posicao: l.atual.posicaoBR }));
    legendas[`${j.id}|capa`] = legendaCapa(j.id);
    legendas[`${j.id}|internacional`] = legendaInternacional(j.id);
    if (temVitorias(j.id)) {
      legendas[`${j.id}|vitorias`] = legendaVitorias(j.id);
      legendas[`${j.id}|partidas`] = legendaPartidas(j.id);
    }
    for (const p of PERIODOS) {
      for (const m of MODELOS_RANKING) {
        legendas[`${j.id}|${p.id}|${m.id}`] = m.id === "subiu" || m.id === "caiu"
            ? legendaVariacao(j.id, p.id, m.id)
            : m.id === "capa-periodo"
              ? legendaCapaPeriodo(j.id, p.id)
              : legendaCartao(j.id, p.id, m.id);
      }
    }
  }
  for (const p of PERIODOS) legendas[`pontos|${p.id}`] = legendaPontos(p.id);
  for (const p of PERIODOS) for (const m of MODELOS_GERAIS) legendas[`${TODOS}|${p.id}|${m}`] = legendaVariacao(TODOS, p.id, m);
  const animacoes = { ...todasAnimacoes(), ...todasAnimacoesInternacionais() };
  for (const [k, a] of Object.entries(animacoes)) legendas[`${k}|animacao`] = legendaAnimacao(a);
  return (
    <>
      <Cabecalho titulo="Estúdio de cartões" />
      <main className="band cards">
        <div className="wrap">
          <Suspense fallback={<EsqueletoEstudio />}>
            <EstudioCartoes legendas={legendas} jogadores={jogadores} animacoes={animacoes} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

/** Legenda da animação: quem mais subiu e caiu no top 15 entre a primeira e a última coleta do período. */
function legendaAnimacao(a: DadosAnimacao): string {
  if (a.indisponivel) return "";
  if (a.idioma === "en") return legendaAnimacaoEn(a);
  const q0 = a.quadros[0];
  const q1 = a.quadros[a.quadros.length - 1];
  const mov = a.jogadores
    .map((j) => ({ nick: j.nick, antes: q0.pos[j.id]?.[0], agora: q1.pos[j.id]?.[0] }))
    .filter((m): m is { nick: string; antes: number; agora: number } => !!m.antes && !!m.agora && m.agora <= 15)
    .map((m) => ({ ...m, d: m.antes - m.agora }));
  const alta = mov.filter((m) => m.d > 0).sort((x, y) => y.d - x.d)[0];
  const queda = mov.filter((m) => m.d < 0).sort((x, y) => x.d - y.d)[0];
  const partes = [
    a.raca
      ? `O sobe e desce do top 15 brasileiro de ${a.nome} com ${a.raca} ${a.rotuloPeriodo} (posição na raça, pelo MMR dela).`
      : `O sobe e desce do top 15 brasileiro de ${a.nome} ${a.rotuloPeriodo}.`,
  ];
  // Por raça sem a posição no início do período comprovada, a legenda não fala em subida nem queda.
  if (alta && a.variacaoComprovada) partes.push(`Maior subida: ${alta.nick}, de #${alta.antes} para #${alta.agora}.`);
  if (queda && a.variacaoComprovada) partes.push(`Maior queda: ${queda.nick}, de #${queda.antes} para #${queda.agora}.`);
  partes.push(`Dados: ${a.fonte}.`);
  return partes.join("\n");
}

/** Legenda da animação internacional, em inglês: o top 3 atual com o país e a maior subida e queda. */
function legendaAnimacaoEn(a: DadosAnimacao): string {
  const q0 = a.quadros[0];
  const q1 = a.quadros[a.quadros.length - 1];
  const nomes = new Intl.DisplayNames(["en"], { type: "region" });
  const pais = (p: string | null | undefined) => {
    if (!p) return "";
    try {
      return ` (${(nomes.of(p.toUpperCase()) ?? p.toUpperCase()).replace(/ SAR China$/, "")})`;
    } catch {
      return ` (${p.toUpperCase()})`;
    }
  };
  const valor = (v: number) => (a.nivel ? `level ${Math.floor(v)}` : `${v} ${a.rating}`);
  const porId = new Map(a.jogadores.map((j) => [j.id, j]));
  const top3 = Object.entries(q1.pos)
    .filter(([, [p]]) => p <= 3)
    .sort((x, y) => x[1][0] - y[1][0])
    .map(([id, [p, v]]) => `${p}. ${porId.get(id)?.nick}${pais(porId.get(id)?.pais)} · ${valor(v)}`);
  const mov = a.jogadores
    .map((j) => ({ nick: j.nick, antes: q0.pos[j.id]?.[0], agora: q1.pos[j.id]?.[0] }))
    .filter((m): m is { nick: string; antes: number; agora: number } => !!m.antes && !!m.agora && m.agora <= 15 && m.antes <= 15)
    .map((m) => ({ ...m, d: m.antes - m.agora }));
  const alta = mov.filter((m) => m.d > 0).sort((x, y) => y.d - x.d)[0];
  const queda = mov.filter((m) => m.d < 0).sort((x, y) => x.d - y.d)[0];
  const br = a.jogadores.filter((j) => j.pais === "br" && (q1.pos[j.id]?.[0] ?? 99) <= 15).length;
  const partes = [
    `${a.nome} World Top 15 ${a.rotuloPeriodo}${a.nivel ? " (W3Champions level)" : ""}.`,
    ...top3,
  ];
  if (alta) partes.push(`Biggest climb: ${alta.nick}, #${alta.antes} → #${alta.agora}.`);
  if (queda) partes.push(`Biggest drop: ${queda.nick}, #${queda.antes} → #${queda.agora}.`);
  partes.push(br ? `Brazilians in the world top 15: ${br}.` : "No Brazilians in the world top 15 right now.");
  partes.push(`Data: ${a.fonte}.`);
  return partes.join("\n");
}
