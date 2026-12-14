import "server-only";
import { MetaGraphAdsPlatform } from "./meta-graph";
import { SimulatedAdsPlatform } from "./simulated";
import type { AdPlatformId, AdsPlatform } from "./types";

export type { AdsPlatform } from "./types";

/**
 * Escolhe a implementação de cada plataforma.
 * ADS_PROVIDER=simulated (padrão) usa dados simulados para Meta e Google.
 * ADS_PROVIDER=meta usa a Marketing API real para o Meta; o Google segue simulado
 * até a fase 1.5.
 */
export function getAdsPlatform(platform: AdPlatformId): AdsPlatform {
  if (platform === "META" && process.env.ADS_PROVIDER === "meta") {
    return new MetaGraphAdsPlatform(
      {
        appId: required("META_APP_ID"),
        appSecret: required("META_APP_SECRET"),
        redirectUri: required("META_REDIRECT_URI"),
        version: process.env.META_GRAPH_VERSION ?? "v26.0",
        resolvePageId: async () => {
          throw new Error("TODO: ler a página do Facebook escolhida pelo cliente no cadastro.");
        },
      },
      {
        read: async () => {
          throw new Error("TODO: ler o token no cofre de segredos.");
        },
        save: async () => {
          throw new Error("TODO: guardar o token no cofre de segredos.");
        },
      },
    );
  }
  return new SimulatedAdsPlatform(platform);
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Variável de ambiente ${name} não definida.`);
  return value;
}
