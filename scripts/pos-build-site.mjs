// Depois do `next build`: tira de out/ as cópias que o navegador nunca pede.
//
// O export estático grava, para cada página, o mesmo conteúdo em index.txt (pedido na navegação
// pelo roteador, ver next/dist/client/components/router-reducer/fetch-server-response.js) e em
// __next._full.txt (não é pedido pelo cliente: só os segmentos _tree, _index e __PAGE__ são).
// Em 11/12/2026 eram 3.674 pares idênticos só nas páginas de jogador, 138 MB e 3.674 arquivos a
// mais em cada deploy (auditoria da publicação, ciclo 06).
import { readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const OUT = join(process.cwd(), "out");
let apagados = 0;
let bytes = 0;

function varrer(pasta) {
  for (const nome of readdirSync(pasta)) {
    const f = join(pasta, nome);
    const st = statSync(f);
    if (st.isDirectory()) varrer(f);
    else if (nome === "__next._full.txt") {
      bytes += st.size;
      rmSync(f);
      apagados++;
    }
  }
}

varrer(OUT);
console.log(`Pós-build: ${apagados} cópias __next._full.txt apagadas (${(bytes / 1e6).toFixed(0)} MB).`);
