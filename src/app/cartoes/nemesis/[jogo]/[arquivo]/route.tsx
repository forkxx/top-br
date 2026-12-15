import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { prepararCamadas } from "@/lib/cartoes";
import { FORMATOS_NEMESIS, JOGOS_COM_PARTIDAS, ORIGENS_NEMESIS, PERIODOS_NEMESIS, elementoNemesis, rivalidadesDoCartao, type OrigemNemesis } from "@/lib/cartao-nemesis";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotosAvulsas } from "@/lib/fotos-cartao";
import { ehJogoId } from "@/lib/jogos";

// Cartões "Nêmesis BR" e "Nêmesis internacional" (o adversário brasileiro ou estrangeiro que mais tirou ELO
// de cada brasileiro em 24 horas, na semana ou no mês): stories, feed e 16:9. Arquivo: <origem>-<formato>-<período>.png
// (ex.: br-feed-7d.png). Só nos jogos com partidas na fonte (o SC2 fica de fora).
export const dynamic = "force-static";

export function generateStaticParams() {
  return JOGOS_COM_PARTIDAS.flatMap((j) =>
    ORIGENS_NEMESIS.flatMap((o) => FORMATOS_NEMESIS.flatMap((f) => PERIODOS_NEMESIS.map((p) => ({ jogo: j, arquivo: `${o}-${f.id}-${p}.png` })))),
  );
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/nemesis/[jogo]/[arquivo]">) {
  if (await cartoesAdiados("nemesis", params)) return cartaoAdiado();
  const { jogo, arquivo } = await params;
  const m = /^(br|int)-(feed|stories|horizontal)-(24h|48h|7d|30d)\.png$/.exec(arquivo);
  if (!m || !ehJogoId(jogo) || !JOGOS_COM_PARTIDAS.includes(jogo)) return new Response("Cartão não encontrado", { status: 404 });
  const origem = m[1] as OrigemNemesis;
  const formato = m[2] as "feed" | "stories" | "horizontal";
  const periodo = m[3] as "24h" | "48h" | "7d" | "30d";
  const dim = FORMATOS_NEMESIS.find((f) => f.id === formato)!;
  await Promise.all([prepararFotosAvulsas(rivalidadesDoCartao(jogo, periodo, origem).map((x) => x.l.jogador.fotoUrl)), prepararCamadas(jogo)]);
  return respostaCartao(elementoNemesis({ jogoId: jogo, formato, periodo, origem }), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
