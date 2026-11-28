import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaRanking } from "@/components/PaginaRanking";
import { JOGOS, PERIODOS, buscarJogo, ehPeriodo, infoPeriodo } from "@/lib/jogos";

export function generateStaticParams() {
  return JOGOS.flatMap((j) => PERIODOS.map((p) => ({ jogo: j.id, periodo: p.id })));
}

export async function generateMetadata({ params }: PageProps<"/ranking/[jogo]/[periodo]">): Promise<Metadata> {
  const { jogo: id, periodo } = await params;
  const jogo = buscarJogo(id);
  return jogo && ehPeriodo(periodo) ? { title: `Ranking BR de ${jogo.nome} ${infoPeriodo(periodo).curto}` } : {};
}

export default async function Page({ params }: PageProps<"/ranking/[jogo]/[periodo]">) {
  const { jogo: id, periodo } = await params;
  const jogo = buscarJogo(id);
  if (!jogo || !ehPeriodo(periodo)) notFound();
  return <PaginaRanking jogo={jogo} periodo={periodo} />;
}
