// Fila de pedidos de cartão de jogador (issues com o rótulo "pedido-cartao").
// Chamado pelo workflow .github/workflows/pedido-cartao.yml; usa só módulos nativos do Node.
//
//   node --experimental-strip-types scripts/pedido-cartao.ts conferir|aprovar|remover
//
// Entradas (variáveis de ambiente): ISSUE_NUMERO, ISSUE_CORPO (texto do formulário, nunca interpretado
// pelo shell), LIMITE (máximo de jogadores ligados). Saídas em GITHUB_OUTPUT: resultado, titulo e
// comentario (caminho de um arquivo com o texto do comentário).
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const SITE = process.env.SITE ?? "https://forkxx.github.io/top-br";
const ARQUIVO = "dados/cartoes-jogador.json";
const JOGOS: Record<string, string> = { wc3: "WC3", aom: "AoM", aoe2: "AoE2", aoe4: "AoE4", sc2: "SC2" };

type Item = { jogo: string; slug: string; pedido?: number };
type Lista = { _leia?: string; jogadores: Item[] };
type Publico = { jogos: Record<string, { slug: string; nick: string; posicao: number }[]> };

const modo = process.argv[2];
const numero = Number(process.env.ISSUE_NUMERO);
const corpo = process.env.ISSUE_CORPO ?? "";
const limite = Number(process.env.LIMITE ?? "30");

function saida(chave: string, valor: string) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${chave}=${valor.replace(/\n/g, " ")}\n`);
  else console.log(`${chave}=${valor}`);
}

function terminar(resultado: string, comentario: string, titulo = "") {
  const arq = join(tmpdir(), `pedido-${numero}.md`);
  writeFileSync(arq, comentario);
  saida("resultado", resultado);
  saida("comentario", arq);
  saida("titulo", titulo);
  console.log(`${resultado}\n${comentario}`);
}

/** Lê o campo do formulário da issue ("### Rótulo" seguido do valor). */
function campo(rotulo: string) {
  const partes = corpo.split(/^###\s+/m);
  const p = partes.find((x) => x.trim().toLowerCase().startsWith(rotulo.toLowerCase()));
  if (!p) return "";
  const valor = p.split("\n").slice(1).join("\n").trim();
  return valor === "_No response_" ? "" : valor;
}

function normalizarJogo(v: string) {
  const s = v.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (JOGOS[s]) return s;
  if (s.includes("warcraft")) return "wc3";
  if (s.includes("mythology")) return "aom";
  if (s.includes("starcraft")) return "sc2";
  if (s.includes("empires4") || s.endsWith("iv")) return "aoe4";
  if (s.includes("empires2") || s.endsWith("ii")) return "aoe2";
  return "";
}

/** Aceita o link do perfil ou só o slug. */
function normalizarSlug(v: string) {
  const m = v.match(/\/jogador\/([^/?#\s]+)/i);
  const s = decodeURIComponent(m ? m[1] : v.trim().split(/\s/)[0] ?? "");
  return s.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 80);
}

function links(jogo: string, slug: string) {
  return [
    `- Estúdio: ${SITE}/cartoes/?jogo=${jogo}&periodo=7d&modelo=jogador&jogador=${slug}`,
    `- Destaque feed (7 dias): ${SITE}/cartoes/jogador/${jogo}/7d/${slug}.png`,
    `- Destaque stories (7 dias): ${SITE}/cartoes/jogador/${jogo}/7d/stories/${slug}.png`,
    `- Carta: ${SITE}/cartoes/carta/${jogo}/${slug}.png`,
  ].join("\n");
}

function lerLista(): Lista {
  const l = JSON.parse(readFileSync(ARQUIVO, "utf8")) as Lista;
  l.jogadores ??= [];
  return l;
}

async function conferir() {
  const jogo = normalizarJogo(campo("Jogo"));
  const slug = normalizarSlug(campo("Jogador"));
  if (!jogo) {
    return { erro: `Não reconheci o jogo. Use um destes: ${Object.keys(JOGOS).join(", ")}. Edite a issue e o pedido é conferido de novo.` } as const;
  }
  if (!slug) return { erro: "Faltou o jogador. Cole o link do seu perfil no Top BR e edite a issue." } as const;
  const r = await fetch(`${SITE}/cartoes/pedidos.json`, { headers: { "cache-control": "no-cache" } });
  if (!r.ok) throw new Error(`Não foi possível ler ${SITE}/cartoes/pedidos.json (${r.status})`);
  const lista = ((await r.json()) as Publico).jogos[jogo] ?? [];
  const achado = lista.find((x) => x.slug === slug);
  if (!achado) {
    const parecidos = lista.filter((x) => x.slug.includes(slug.split("-")[0]) || slug.includes(x.slug)).slice(0, 5);
    const dica = parecidos.length
      ? `\n\nTalvez seja um destes:\n${parecidos.map((x) => `- ${x.nick}: \`${x.slug}\` (${SITE}/jogador/${x.slug}/)`).join("\n")}`
      : "";
    return {
      erro: `Não achei \`${slug}\` no ranking de ${JOGOS[jogo]} do Top BR. O cartão só sai para quem está no ranking do jogo. Confira o link do seu perfil e edite a issue.${dica}`,
    } as const;
  }
  return { jogo, slug, nick: achado.nick, posicao: achado.posicao } as const;
}

async function main() {
  if (modo === "remover") {
    const l = lerLista();
    const antes = l.jogadores.length;
    l.jogadores = l.jogadores.filter((x) => x.pedido !== numero);
    if (l.jogadores.length === antes) return terminar("nada", "");
    writeFileSync(ARQUIVO, JSON.stringify(l, null, 2) + "\n");
    return terminar("removido", "Pedido fechado: o cartão saiu da lista de geração para o site continuar publicando rápido. Os links param de funcionar na próxima publicação.");
  }

  const p = await conferir();
  if ("erro" in p) return terminar("invalido", `⚠️ ${p.erro}`);
  const nome = `${p.nick} (${JOGOS[p.jogo]})`;
  const l = lerLista();
  const ja = l.jogadores.find((x) => x.jogo === p.jogo && x.slug.toLowerCase() === p.slug);
  // Mesmo pedido aprovado de novo (rótulo tirado e colocado): nada a fazer.
  if (ja && ja.pedido === numero) return terminar("mesmo", "");
  if (ja) {
    return terminar(
      "duplicado",
      `O cartão de ${nome} já está ligado${ja.pedido ? ` (pedido #${ja.pedido})` : ""}. Os links:\n\n${links(p.jogo, p.slug)}`,
      `Cartão: ${nome}`,
    );
  }

  if (modo === "conferir") {
    return terminar(
      "valido",
      `Pedido conferido: ${nome}, #${p.posicao} no Top BR. Está na fila esperando a aprovação do Max. Quando for aprovado, os links aparecem aqui.`,
      `Cartão: ${nome}`,
    );
  }

  if (modo === "aprovar") {
    if (l.jogadores.length >= limite) {
      return terminar(
        "cheio",
        `A lista de cartões ligados está cheia (${l.jogadores.length} de ${limite}) e o pedido voltou para a fila. Feche um pedido aprovado antigo para liberar espaço e coloque o rótulo \`aprovado\` de novo.`,
      );
    }
    l.jogadores.push({ jogo: p.jogo, slug: p.slug, pedido: numero });
    writeFileSync(ARQUIVO, JSON.stringify(l, null, 2) + "\n");
    return terminar(
      "aprovado",
      `✅ Aprovado! O site está sendo publicado de novo e o cartão de ${nome} fica pronto em uns 5 minutos:\n\n${links(p.jogo, p.slug)}\n\nO cartão fica ligado enquanto esta issue estiver aberta. Ao fechar, ele sai da lista.`,
      `Cartão: ${nome}`,
    );
  }
  throw new Error(`Modo desconhecido: ${modo}`);
}

await main();
