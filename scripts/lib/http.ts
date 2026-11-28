// Chamadas HTTP da coleta: User-Agent genérico do projeto, tempo limite,
// novas tentativas com espera e uma pausa entre chamadas para não sobrecarregar as fontes.

const USER_AGENT = "top-br-coleta/1.0 (+https://github.com/forkxx/top-br)";

export const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function buscarJson<T = unknown>(url: string, opcoes: { tentativas?: number; pausaMs?: number } = {}): Promise<T> {
  const { tentativas = 3, pausaMs = 1000 } = opcoes;
  let ultimoErro: unknown;
  for (let i = 0; i < tentativas; i++) {
    if (i > 0) await esperar(2000 * 2 ** i);
    try {
      const resposta = await fetch(url, {
        headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
        signal: AbortSignal.timeout(30_000),
      });
      if (resposta.status === 404) throw new ErroDefinitivo(`404 em ${url}`);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${url}`);
      const dados = (await resposta.json()) as T;
      await esperar(pausaMs);
      return dados;
    } catch (erro) {
      ultimoErro = erro;
      if (erro instanceof ErroDefinitivo) break;
      console.warn(`  tentativa ${i + 1} falhou: ${(erro as Error).message}`);
    }
  }
  throw ultimoErro;
}

export class ErroDefinitivo extends Error {}

/** Lança erro se a condição falhar: cada adaptador valida o formato da resposta. */
export function validar(condicao: unknown, mensagem: string): asserts condicao {
  if (!condicao) throw new Error(`Resposta inesperada da fonte: ${mensagem}`);
}
