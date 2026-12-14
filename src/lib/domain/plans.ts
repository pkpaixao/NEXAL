/**
 * Planos do NEXAL. Preços base valem para nichos com fator 1,0.
 * O Master (futuro, com IA) fica fora do MVP.
 */
export type PlanId = "GOLD" | "PLATINUM" | "DIAMOND";

export type Channel = "META" | "GOOGLE" | "WHATSAPP";

export type Plan = {
  id: PlanId;
  name: string;
  baseMonthlyCents: number;
  /** Verba de mídia mínima sugerida por mês (nicho 1,0). */
  baseMediaCents: number;
  channels: Channel[];
  maxActiveCampaigns: number;
  creativesPerMonth: number | "unlimited";
  highlights: string[];
};

export const PLANS: Record<PlanId, Plan> = {
  GOLD: {
    id: "GOLD",
    name: "Gold",
    baseMonthlyCents: 19700,
    baseMediaCents: 30000,
    channels: ["META"],
    maxActiveCampaigns: 1,
    creativesPerMonth: 4,
    highlights: [
      "Instagram e Facebook",
      "1 campanha ativa",
      "4 criativos por mês a partir de modelos do nicho",
      "Painel com alcance, cliques e custo por clique",
      "Relatório mensal",
    ],
  },
  PLATINUM: {
    id: "PLATINUM",
    name: "Platinum",
    baseMonthlyCents: 39700,
    baseMediaCents: 60000,
    channels: ["META", "GOOGLE"],
    maxActiveCampaigns: 3,
    creativesPerMonth: 8,
    highlights: [
      "Tudo do Gold",
      "Google Pesquisa e Maps",
      "Até 3 campanhas",
      "Ajuste semanal automático da verba",
      "Resultado por bairro ou região",
    ],
  },
  DIAMOND: {
    id: "DIAMOND",
    name: "Diamond",
    baseMonthlyCents: 69700,
    baseMediaCents: 100000,
    channels: ["META", "GOOGLE", "WHATSAPP"],
    maxActiveCampaigns: 5,
    creativesPerMonth: "unlimited",
    highlights: [
      "Tudo do Platinum",
      "Anúncio que abre conversa no WhatsApp",
      "Bot de boas-vindas com cupom",
      "Remarketing para quem clicou",
      "Reunião mensal de resultados",
    ],
  },
};

export const PLAN_LIST = Object.values(PLANS);
export const PLAN_ORDER: PlanId[] = ["GOLD", "PLATINUM", "DIAMOND"];

export function isPlanId(value: string): value is PlanId {
  return value in PLANS;
}

export function getPlan(id: string): Plan {
  if (!isPlanId(id)) throw new Error(`Plano desconhecido: ${id}`);
  return PLANS[id];
}

/** Teste grátis: 7 dias no Gold, com a mídia paga pelo NEXAL. */
export const TRIAL = {
  days: 7,
  plan: "GOLD" as PlanId,
  mediaBudgetCents: 7000,
};
