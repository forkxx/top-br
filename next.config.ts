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
};

export default nextConfig;
