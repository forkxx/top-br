// Top mundial de cada jogo (todas as nacionalidades), gravado pela coleta em
// dados/mundial/<jogo>.json. Só o que a fonte informa: conta sem país fica sem país.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { contaExcluida, limparNick, nickExibido } from "./dados";
import type { JogoId } from "./tipos";
import type { TopoMundialColetado } from "./tipos-coleta";

const PASTA = join(process.cwd(), "dados", "mundial");
const cache = new Map<JogoId, TopoMundialColetado | null>();

export function topoMundial(jogoId: JogoId): TopoMundialColetado | null {
  if (!cache.has(jogoId)) {
    let dado: TopoMundialColetado | null = null;
    const arquivo = join(PASTA, `${jogoId}.json`);
    if (existsSync(arquivo)) {
      try {
        const t = JSON.parse(readFileSync(arquivo, "utf8")) as TopoMundialColetado;
        // Contas da lista de exclusão (conta extra, hacker) saem também do top mundial.
        const entradas = Array.isArray(t?.entradas) ? t.entradas.filter((e) => !contaExcluida(jogoId, e.idExterno)).map((e) => ({ ...e, nick: nickExibido(jogoId, e.idExterno, limparNick(e.nick)) })) : [];
        if (entradas.length) dado = { ...t, entradas };
      } catch {
        dado = null;
      }
    }
    cache.set(jogoId, dado);
  }
  return cache.get(jogoId) ?? null;
}

// Os posts internacionais saem em inglês (pedido do Max), então os países também.
const nomesPaises = new Intl.DisplayNames(["en"], { type: "region" });

/** Nome do país em inglês ("Germany"); a sigla em maiúsculas se o código não for reconhecido. */
export function nomeDoPais(pais: string): string {
  const codigo = pais.toUpperCase();
  try {
    return nomesPaises.of(codigo) ?? codigo;
  } catch {
    return codigo;
  }
}
