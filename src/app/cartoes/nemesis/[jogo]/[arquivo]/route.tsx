import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { prepararCamadas } from "@/lib/cartoes";
import { FORMATOS_NEMESIS, JOGOS_COM_PARTIDAS, PERIODOS_NEMESIS, elementoNemesis, rivalidadesDoCartao } from "@/lib/cartao-nemesis";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotosAvulsas } from "@/lib/fotos-cartao";
import { ehJogoId } from "@/lib/jogos";

// Cartão "Nêmesis" (o adversário que mais tirou ELO de cada brasileiro na semana ou no mês): stories e feed.
// Arquivo: <formato>-<período>.png (ex.: feed-7d.png). Só nos jogos com partidas na fonte (o SC2 fica de fora).
export const dynamic = "force-static";

export function generateStaticParams() {
  return JOGOS_COM_PARTIDAS.flatMap((j) => FORMATOS_NEMESIS.flatMap((f) => PERIODOS_NEMESIS.map((p) => ({ jogo: j, arquivo: `${f.id}-${p}.png` }))));
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/nemesis/[jogo]/[arquivo]">) {
  if (await cartoesAdiados("nemesis", params)) return cartaoAdiado();
  const { jogo, arquivo } = await params;
  const m = /^(feed|stories)-(7d|30d)\.png$/.exec(arquivo);
  if (!m || !ehJogoId(jogo) || !JOGOS_COM_PARTIDAS.includes(jogo)) return new Response("Cartão não encontrado", { status: 404 });
  const formato = m[1] as "feed" | "stories";
  const periodo = m[2] as "7d" | "30d";
  const dim = FORMATOS_NEMESIS.find((f) => f.id === formato)!;
  await Promise.all([prepararFotosAvulsas(rivalidadesDoCartao(jogo, periodo).map((x) => x.l.jogador.fotoUrl)), prepararCamadas(jogo)]);
  return respostaCartao(elementoNemesis({ jogoId: jogo, formato, periodo }), { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO });
}
