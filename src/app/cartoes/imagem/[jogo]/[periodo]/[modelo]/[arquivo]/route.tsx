import { cartaoAdiado, cartoesAdiados, respostaCartao } from "@/lib/png-cartao";
import { FORMATOS, MODELOS_GERAIS, MODELOS_RANKING, ehFormato, ehModeloRanking, prepararCamadas, elementoCartao } from "@/lib/cartoes";
import { TODOS, ehJogoOuTodos, elementoVariacao, prepararCamadasGerais } from "@/lib/cartoes-variacao";
import { elementoCapaPeriodo } from "@/lib/capa-periodo";
import { FONTES_CARTAO } from "@/lib/fontes-cartao";
import { prepararFotos } from "@/lib/fotos-cartao";
import { JOGOS, PERIODOS, ehPeriodo } from "@/lib/jogos";

// Necessário no export estático: cada cartão vira um arquivo PNG no build.
export const dynamic = "force-static";

export function generateStaticParams() {
  const porJogo = JOGOS.flatMap((j) =>
    PERIODOS.flatMap((p) =>
      MODELOS_RANKING.flatMap((m) => FORMATOS.map((f) => ({ jogo: j.id, periodo: p.id, modelo: m.id, arquivo: `${f.id}.png` }))),
    ),
  );
  // Cartões gerais (todos os jogos juntos): só quem subiu e quem caiu.
  const gerais = PERIODOS.flatMap((p) =>
    MODELOS_GERAIS.flatMap((m) => FORMATOS.map((f) => ({ jogo: TODOS, periodo: p.id, modelo: m, arquivo: `${f.id}.png` }))),
  );
  return [...porJogo, ...gerais];
}

export async function GET(_req: Request, { params }: RouteContext<"/cartoes/imagem/[jogo]/[periodo]/[modelo]/[arquivo]">) {
  if (cartoesAdiados()) return cartaoAdiado();
  const { jogo, periodo, modelo, arquivo } = await params;
  const formato = arquivo.replace(/\.png$/, "");
  if (!ehJogoOuTodos(jogo) || !ehPeriodo(periodo) || !ehModeloRanking(modelo) || !arquivo.endsWith(".png") || !ehFormato(formato)) {
    return new Response("Cartão não encontrado", { status: 404 });
  }
  const dim = FORMATOS.find((f) => f.id === formato)!;
  const opcoes = { width: dim.largura, height: dim.altura, fonts: FONTES_CARTAO };
  if (jogo === TODOS) {
    if (modelo !== "subiu" && modelo !== "caiu") return new Response("Cartão não encontrado", { status: 404 });
    await Promise.all([...JOGOS.map((j) => prepararFotos(j.id)), prepararCamadasGerais()]);
    return respostaCartao(elementoVariacao({ alvo: TODOS, periodo, modelo, formato }), opcoes);
  }
  await Promise.all([prepararFotos(jogo), prepararCamadas(jogo)]);
  const elemento =
    modelo === "subiu" || modelo === "caiu"
      ? elementoVariacao({ alvo: jogo, periodo, modelo, formato })
      : modelo === "capa-periodo"
        ? elementoCapaPeriodo({ jogoId: jogo, periodo, formato })
        : elementoCartao({ jogoId: jogo, periodo, formato });
  return respostaCartao(elemento, opcoes);
}
