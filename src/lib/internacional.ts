// Top mundial de cada jogo (todas as nacionalidades), gravado pela coleta em
// dados/mundial/<jogo>.json. Só o que a fonte informa: conta sem país fica sem país.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { contaExcluida, limparNick, nickExibido, paisExibido } from "./dados";
import { fotoGrande } from "./foto-grande";
import type { JogoId } from "./tipos";
import type { TopoMundialColetado } from "./tipos-coleta";

const PASTA = join(process.cwd(), "dados", "mundial");
const cache = new Map<JogoId, TopoMundialColetado | null>();
const cacheHistorico = new Map<JogoId, TopoMundialColetado[]>();

/** Lê um arquivo do top mundial. Contas da lista de exclusão (conta extra, hacker) saem também daqui. */
function lerTopo(jogoId: JogoId, arquivo: string): TopoMundialColetado | null {
  if (!existsSync(arquivo)) return null;
  try {
    const t = JSON.parse(readFileSync(arquivo, "utf8")) as TopoMundialColetado;
    const limpar = (l: unknown) =>
      Array.isArray(l)
        ? (l as TopoMundialColetado["entradas"]).filter((e) => !contaExcluida(jogoId, e.idExterno)).map((e) => ({ ...e, nick: nickExibido(jogoId, e.idExterno, limparNick(e.nick)), pais: paisExibido(jogoId, e.idExterno, e.pais), avatar: fotoGrande(e.avatar) }))
        : [];
    const entradas = limpar(t?.entradas);
    const porNivel = limpar(t?.porNivel);
    if (!entradas.length || typeof t.coletadoEm !== "string") return null;
    return { ...t, entradas, ...(porNivel.length ? { porNivel } : { porNivel: undefined }) };
  } catch {
    return null;
  }
}

export function topoMundial(jogoId: JogoId): TopoMundialColetado | null {
  if (!cache.has(jogoId)) cache.set(jogoId, lerTopo(jogoId, join(PASTA, `${jogoId}.json`)));
  return cache.get(jogoId) ?? null;
}

/**
 * As coletas do top mundial guardadas em dados/mundial/historico/<jogo>/ (desde 30/11/2026, com as
 * versões anteriores tiradas do git), da mais antiga para a mais nova, terminando na atual.
 */
export function historicoMundial(jogoId: JogoId): TopoMundialColetado[] {
  if (!cacheHistorico.has(jogoId)) {
    const pasta = join(PASTA, "historico", jogoId);
    const lista: TopoMundialColetado[] = [];
    if (existsSync(pasta)) {
      for (const f of readdirSync(pasta).filter((n) => n.endsWith(".json")).sort()) {
        const t = lerTopo(jogoId, join(pasta, f));
        if (t) lista.push(t);
      }
    }
    const atual = topoMundial(jogoId);
    if (atual && !lista.some((t) => t.coletadoEm === atual.coletadoEm)) lista.push(atual);
    lista.sort((a, b) => a.coletadoEm.localeCompare(b.coletadoEm));
    cacheHistorico.set(jogoId, lista);
  }
  return cacheHistorico.get(jogoId)!;
}

// Os posts internacionais saem em inglês (pedido do Max), então os países também.
const nomesPaises = new Intl.DisplayNames(["en"], { type: "region" });

/** Nome do país em inglês ("Germany"); a sigla em maiúsculas se o código não for reconhecido. */
export function nomeDoPais(pais: string): string {
  const codigo = pais.toUpperCase();
  try {
    return (nomesPaises.of(codigo) ?? codigo).replace(/ SAR China$/, "");
  } catch {
    return codigo;
  }
}
