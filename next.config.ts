import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // O painel é todo por usuário logado, então o MVP renderiza por requisição.
  // Cache Components pode ser ligado depois para a landing page.
  cacheComponents: false,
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
