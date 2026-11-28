import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaRanking } from "@/components/PaginaRanking";
import { JOGOS, PERIODO_PADRAO, buscarJogo } from "@/lib/jogos";

export function generateStaticParams() {
  return JOGOS.map((j) => ({ jogo: j.id }));
}

export async function generateMetadata({ params }: PageProps<"/ranking/[jogo]">): Promise<Metadata> {
  const jogo = buscarJogo((await params).jogo);
  return jogo ? { title: `Ranking BR de ${jogo.nome}` } : {};
}

export default async function Page({ params }: PageProps<"/ranking/[jogo]">) {
  const jogo = buscarJogo((await params).jogo);
  if (!jogo) notFound();
  return <PaginaRanking jogo={jogo} periodo={PERIODO_PADRAO} />;
}
