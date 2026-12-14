import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O painel é todo por usuário logado, então o MVP renderiza por requisição.
  // Cache Components pode ser ligado depois para a landing page.
  cacheComponents: false,
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
