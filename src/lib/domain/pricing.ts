import { getNiche, type NicheId } from "./niches";
import { getPlan, type PlanId } from "./plans";

/**
 * Modelo de cobrança. A decisão entre os dois ainda está em aberto com os sócios,
 * então tudo que depende dela passa por `quote()`.
 *
 * - MONTHLY_PLUS_MEDIA (padrão): o cliente paga a mensalidade ao NEXAL e a verba de
 *   mídia direto ao Meta/Google, no cartão dele, dentro da própria conta de anúncios.
 * - ALL_INCLUSIVE: preço único cobrado pelo NEXAL, com a mídia inclusa; o NEXAL paga
 *   as plataformas e assume o risco de custo por clique.
 */
export type BillingModel = "MONTHLY_PLUS_MEDIA" | "ALL_INCLUSIVE";

export function currentBillingModel(): BillingModel {
  const value = process.env.NEXAL_BILLING_MODEL;
  return value === "ALL_INCLUSIVE" ? "ALL_INCLUSIVE" : "MONTHLY_PLUS_MEDIA";
}

export type Quote = {
  plan: PlanId;
  niche: NicheId;
  billingModel: BillingModel;
  /** Mensalidade NEXAL (gestão e tecnologia). */
  monthlyFeeCents: number;
  /** Verba de mídia sugerida por mês. */
  mediaBudgetCents: number;
  /** O que o NEXAL cobra do cliente por mês. */
  chargeCents: number;
  /** Quem paga a mídia às plataformas. */
  mediaPaidBy: "CLIENT" | "NEXAL";
  /** Faixa de cliques estimados por mês. */
  estimatedClicks: [number, number];
};

/** Aplica o fator do nicho e arredonda para preço "terminado em 7" (ex.: 256,10 → 257). */
export function applyNicheFactor(baseCents: number, factor: number): number {
  if (factor === 1) return baseCents;
  const reais = (baseCents / 100) * factor;
  return (Math.ceil(reais / 10) * 10 - 3) * 100;
}

/** Arredonda verba para múltiplos de R$ 50. */
function roundMedia(cents: number): number {
  return Math.ceil(cents / 5000) * 5000;
}

/** Margem sobre a mídia no modelo de preço único (cobre risco de CPC e taxa do gateway). */
const ALL_INCLUSIVE_MEDIA_MARKUP = 1.15;

export function quote(planId: PlanId, nicheId: NicheId, model: BillingModel = currentBillingModel()): Quote {
  const plan = getPlan(planId);
  const niche = getNiche(nicheId);
  const monthlyFeeCents = applyNicheFactor(plan.baseMonthlyCents, niche.priceFactor);
  const mediaBudgetCents = roundMedia(plan.baseMediaCents * niche.mediaFactor);
  const [cpcMin, cpcMax] = niche.cpcRangeCents;
  const estimatedClicks: [number, number] = [
    Math.round(mediaBudgetCents / cpcMax / 50) * 50,
    Math.round(mediaBudgetCents / cpcMin / 50) * 50,
  ];

  if (model === "ALL_INCLUSIVE") {
    const mediaCharge = Math.ceil((mediaBudgetCents * ALL_INCLUSIVE_MEDIA_MARKUP) / 1000) * 1000;
    return {
      plan: planId,
      niche: nicheId,
      billingModel: model,
      monthlyFeeCents,
      mediaBudgetCents,
      chargeCents: monthlyFeeCents + mediaCharge,
      mediaPaidBy: "NEXAL",
      estimatedClicks,
    };
  }

  return {
    plan: planId,
    niche: nicheId,
    billingModel: model,
    monthlyFeeCents,
    mediaBudgetCents,
    chargeCents: monthlyFeeCents,
    mediaPaidBy: "CLIENT",
    estimatedClicks,
  };
}

/** Custos variáveis estimados por cliente (doc de escopo, seção Custos e margem). */
export const VARIABLE_COSTS = {
  toolsAndAiCents: 4000,
  supportCents: 6000,
  gatewayRate: 0.03,
};

export function contributionMargin(chargeCents: number, mediaCostCents = 0) {
  const gateway = Math.round(chargeCents * VARIABLE_COSTS.gatewayRate);
  const margin = chargeCents - mediaCostCents - VARIABLE_COSTS.toolsAndAiCents - VARIABLE_COSTS.supportCents - gateway;
  return { marginCents: margin, marginRate: chargeCents > 0 ? margin / chargeCents : 0 };
}
