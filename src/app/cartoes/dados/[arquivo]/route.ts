import { dadosAnimacao } from "@/lib/animacao";
import { fonteDoJogo } from "@/lib/dados";
import { fotoPronta, prepararFotos } from "@/lib/fotos-cartao";
import { iconeFaccaoCartao } from "@/lib/icones-faccao-cartao";
import { iconeJogoCartao } from "@/lib/icones-jogo-cartao";
import { JOGOS, PERIODOS, buscarJogo } from "@/lib/jogos";
import { dataDaColeta, rankingDoJogo, serieDaConta } from "@/lib/ranking";
import type { DadosCartaoJogo } from "@/lib/gerador-tipos";
import type { JogoId, Periodo } from "@/lib/tipos";

// Dados de um jogo para o gerador de cartões de jogador do navegador (um JSON por jogo, só baixado
// quando alguém pede um cartão): o ranking dos três períodos, a série de ELO de cada conta e os
// ícones já embutidos. As fotos ficam num segundo JSON (<jogo>-fotos.json), conferidas e embutidas
// no build como nos PNGs, para o navegador não depender da fonte nem buscar nada fora do site.
export const dynamic = "force-static";

/** Pontos da série no destaque do jogador (o mesmo número usado no cartão). */
const PONTOS_SERIE = 40;

export function generateStaticParams() {
  return JOGOS.flatMap((j) => [{ arquivo: `${j.id}.json` }, { arquivo: `${j.id}-fotos.json` }]);
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/dados/[arquivo]">) {
  const { arquivo } = await params;
  const ehFotos = arquivo.endsWith("-fotos.json");
  const jogo = buscarJogo(arquivo.replace(/(-fotos)?\.json$/, ""));
  if (!jogo) return new Response("Jogo não encontrado", { status: 404 });
  const id: JogoId = jogo.id;
  if (ehFotos) {
    // As fotos de quem está no ranking (o mesmo top dos cartões), já em data URI.
    await prepararFotos(id);
    const fotos: Record<string, string> = {};
    for (const l of rankingDoJogo(id, "7d")) {
      const f = l.jogador.fotoUrl ? fotoPronta(l.jogador.fotoUrl) : null;
      if (f) fotos[l.jogador.fotoUrl!] = f;
    }
    // E as de quem aparece na animação do top 15 (pode ter saído do ranking atual).
    for (const p of PERIODOS)
      for (const j of dadosAnimacao(id, p.id).jogadores) {
        const f = j.fotoUrl ? fotoPronta(j.fotoUrl) : null;
        if (f) fotos[j.fotoUrl!] = f;
      }
    return Response.json(fotos);
  }
  const ranking = {} as Record<Periodo, ReturnType<typeof rankingDoJogo>>;
  const series = {} as Record<Periodo, Record<string, number[]>>;
  const faccoes = new Set(jogo.faccoes);
  for (const p of PERIODOS) {
    ranking[p.id] = rankingDoJogo(id, p.id);
    series[p.id] = {};
    for (const l of ranking[p.id]) {
      series[p.id][l.conta.id] = serieDaConta(l.conta.id, id, p.id, PONTOS_SERIE);
      if (l.conta.faccaoPrincipal) faccoes.add(l.conta.faccaoPrincipal);
    }
  }
  const iconesFaccao: Record<string, string> = {};
  for (const f of faccoes) {
    const img = iconeFaccaoCartao(id, f);
    if (img) iconesFaccao[f] = img;
  }
  const dados: DadosCartaoJogo = {
    jogo: id,
    dataColeta: dataDaColeta(id)?.toISOString() ?? null,
    fonte: fonteDoJogo(id),
    pontosSerie: PONTOS_SERIE,
    ranking,
    series,
    iconeJogo: iconeJogoCartao(id),
    iconesFaccao,
  };
  return Response.json(dados);
}
