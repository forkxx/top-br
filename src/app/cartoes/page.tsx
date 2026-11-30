import type { Metadata } from "next";
import { Suspense } from "react";
import { Cabecalho } from "@/components/Cabecalho";
import { EstudioCartoes, EsqueletoEstudio } from "@/components/EstudioCartoes";
import { MODELOS_GERAIS, MODELOS_RANKING, legendaCapa, legendaCartao } from "@/lib/cartoes";
import { legendaAbertura } from "@/lib/capa-abertura";
import { legendaMundial } from "@/lib/cartao-mundial";
import { legendaInternacional } from "@/lib/cartao-internacional";
import { legendaPontos } from "@/lib/cartao-pontos";
import { legendaRelatorio } from "@/lib/cartao-relatorio";
import { TODOS, legendaVariacao } from "@/lib/cartoes-variacao";
import { JOGOS, PERIODOS } from "@/lib/jogos";
import { rankingDoJogo } from "@/lib/ranking";
import type { JogoId } from "@/lib/tipos";
import { todasAnimacoes, type DadosAnimacao } from "@/lib/animacao";

export const metadata: Metadata = { title: "Estúdio de cartões" };

export default function Page() {
  const legendas: Record<string, string> = { relatorio: legendaRelatorio(), abertura: legendaAbertura(), mundial: legendaMundial() };
  const jogadores = {} as Record<JogoId, { slug: string; nick: string; posicao: number }[]>;
  for (const j of JOGOS) {
    // Cartões de jogador saem para todo o ranking: gerados no navegador, com a legenda calculada lá.
    jogadores[j.id] = rankingDoJogo(j.id, "7d").map((l) => ({ slug: l.jogador.slug, nick: l.conta.nickNoJogo, posicao: l.atual.posicaoBR }));
    legendas[`${j.id}|capa`] = legendaCapa(j.id);
    legendas[`${j.id}|internacional`] = legendaInternacional(j.id);
    for (const p of PERIODOS) {
      for (const m of MODELOS_RANKING) {
        legendas[`${j.id}|${p.id}|${m.id}`] = m.id === "subiu" || m.id === "caiu" ? legendaVariacao(j.id, p.id, m.id) : legendaCartao(j.id, p.id, m.id);
      }
    }
  }
  for (const p of PERIODOS) legendas[`pontos|${p.id}`] = legendaPontos(p.id);
  for (const p of PERIODOS) for (const m of MODELOS_GERAIS) legendas[`${TODOS}|${p.id}|${m}`] = legendaVariacao(TODOS, p.id, m);
  const animacoes = todasAnimacoes();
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
