// Imprime quantos cartões foram reaproveitados do cache e quantos foram desenhados neste build,
// a partir do registro que src/lib/png-cartao.ts grava em .cache-cartoes/.registro, e apaga o
// registro (ele não deve ir para o cache). Usado pelo pos-build-cartoes.mjs e pelos jobs de
// cartões do workflow (.github/workflows/pages.yml). Uso: node scripts/resumo-cartoes.mjs [rótulo]
import { appendFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export function resumoCartoes(rotulo = "") {
  const arquivo = join(process.cwd(), ".cache-cartoes", ".registro");
  let reaproveitados = 0;
  let desenhados = 0;
  let msDesenho = 0;
  if (existsSync(arquivo)) {
    for (const linha of readFileSync(arquivo, "utf8").split("\n")) {
      const [tipo, ms] = linha.split("\t");
      if (tipo === "R") reaproveitados++;
      else if (tipo === "D") {
        desenhados++;
        msDesenho += Number(ms) || 0;
      }
    }
    rmSync(arquivo, { force: true });
  }
  const media = desenhados ? ` (média de ${(msDesenho / desenhados / 1000).toFixed(1).replace(".", ",")} s por cartão desenhado)` : "";
  const texto = `Cartões${rotulo ? ` [${rotulo}]` : ""}: ${reaproveitados} reaproveitados do cache, ${desenhados} desenhados agora${media}.`;
  console.log(texto);
  if (process.env.GITHUB_STEP_SUMMARY) {
    try {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${texto}\n`);
    } catch {
      // Só resumo.
    }
  }
  return { reaproveitados, desenhados };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) resumoCartoes(process.argv[2]);
