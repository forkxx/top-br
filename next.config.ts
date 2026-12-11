import { availableParallelism } from "node:os";
import type { NextConfig } from "next";

// No GitHub Pages o site fica em https://<usuário>.github.io/top-br/,
// então o workflow de deploy define NEXT_PUBLIC_BASE_PATH=/top-br.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // Exporta HTML e PNG estáticos em `out/`, servidos sem servidor Node.
  // (Cache Components fica desligado porque não funciona com export estático.)
  output: "export",
  trailingSlash: true,
  basePath,
  // O Next usa CPUs − 1 workers para gerar as páginas; o runner do GitHub tem 4 CPUs e o processo
  // principal fica quase parado nessa fase. Com todos: geração de 62 s para 52 s (auditoria, ciclo 14).
  experimental: { cpus: availableParallelism() },
};

export default nextConfig;
