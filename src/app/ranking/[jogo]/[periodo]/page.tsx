import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaRanking } from "@/components/PaginaRanking";
import { JOGOS, PERIODOS, buscarJogo, ehPeriodo, infoPeriodo } from "@/lib/jogos";
import { descricaoRanking, metadadosDaPagina } from "@/lib/compartilhar";

export function generateStaticParams() {
  return JOGOS.flatMap((j) => PERIODOS.map((p) => ({ jogo: j.id, periodo: p.id })));
}

export async function generateMetadata({ params }: PageProps<"/ranking/[jogo]/[periodo]">): Promise<Metadata> {
  const { jogo: id, periodo } = await params;
  const jogo = buscarJogo(id);
  if (!jogo || !ehPeriodo(periodo)) return {};
  return metadadosDaPagina({
    titulo: `Ranking BR de ${jogo.nome} ${infoPeriodo(periodo).curto}`,
    descricao: descricaoRanking(jogo, periodo),
    caminho: `/ranking/${jogo.id}/${periodo}/`,
    jogo: jogo.id,
  });
}

export default async function Page({ params }: PageProps<"/ranking/[jogo]/[periodo]">) {
  const { jogo: id, periodo } = await params;
  const jogo = buscarJogo(id);
  if (!jogo || !ehPeriodo(periodo)) notFound();
  return <PaginaRanking jogo={jogo} periodo={periodo} />;
}
