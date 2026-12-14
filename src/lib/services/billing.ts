import "server-only";
import { db } from "../db";
import { getPlan, isPlanId, PLAN_ORDER, TRIAL, type PlanId } from "../domain/plans";
import { quote } from "../domain/pricing";
import type { NicheId } from "../domain/niches";
import { getPaymentGateway, type PaymentMethod } from "../integrations/payments";

export class BillingError extends Error {}

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * 86400000);
}

/** Cria a assinatura em teste grátis (Gold, 7 dias, mídia por conta do NEXAL). */
export async function startTrial(input: { businessId: string; niche: NicheId; desiredPlan: PlanId; ownerName: string; email: string; businessName: string; now?: Date }) {
  const now = input.now ?? new Date();
  const trialQuote = quote(TRIAL.plan, input.niche);
  const customer = await getPaymentGateway().createCustomer({ name: input.ownerName, email: input.email, businessName: input.businessName });
  return db.subscription.create({
    data: {
      businessId: input.businessId,
      plan: TRIAL.plan,
      desiredPlan: input.desiredPlan,
      status: "TRIALING",
      billingModel: trialQuote.billingModel,
      monthlyFeeCents: trialQuote.monthlyFeeCents,
      mediaBudgetCents: TRIAL.mediaBudgetCents,
      trialEndsAt: addDays(now, TRIAL.days),
      gatewayCustomerId: customer.customerId,
    },
  });
}

/**
 * Ativa (ou troca) o plano pago. Gera a primeira fatura do período;
 * o plano só fica ATIVO quando a fatura é paga.
 */
export async function choosePlan(businessId: string, planId: string, method: PaymentMethod, now = new Date()) {
  if (!isPlanId(planId)) throw new BillingError("Plano inválido.");
  const business = await db.business.findUniqueOrThrow({ where: { id: businessId }, include: { subscription: true } });
  const sub = business.subscription;
  if (!sub) throw new BillingError("Assinatura não encontrada.");

  const q = quote(planId, business.niche as NicheId);
  const plan = getPlan(planId);
  const gateway = getPaymentGateway();
  const charge = await gateway.createCharge({
    customerId: sub.gatewayCustomerId ?? "",
    amountCents: q.chargeCents,
    description: `NEXAL ${plan.name} · mensalidade`,
    dueDate: now,
    method,
  });

  const paid = charge.status === "PAID";
  await db.$transaction([
    db.invoice.create({
      data: {
        subscriptionId: sub.id,
        description: `Plano ${plan.name} · ${now.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}`,
        amountCents: q.chargeCents,
        status: paid ? "PAID" : "PENDING",
        method,
        dueDate: addDays(now, 3),
        paidAt: paid ? now : null,
        gatewayChargeId: charge.gatewayChargeId,
        pixCopyPaste: charge.pixCopyPaste,
      },
    }),
    db.subscription.update({
      where: { id: sub.id },
      data: {
        desiredPlan: planId,
        billingModel: q.billingModel,
        ...(paid ? activationData(planId, q.monthlyFeeCents, q.mediaBudgetCents, now) : {}),
      },
    }),
    ...(paid ? [endTrialCampaigns(businessId)] : []),
  ]);
  return { paid };
}

function activationData(planId: PlanId, monthlyFeeCents: number, mediaBudgetCents: number, now: Date) {
  return {
    plan: planId,
    status: "ACTIVE",
    monthlyFeeCents,
    mediaBudgetCents,
    trialEndsAt: null,
    currentPeriodEnd: addDays(now, 30),
  };
}

/** Ao virar pagante, a campanha do teste (verba do NEXAL) é encerrada e o cliente publica a do plano. */
function endTrialCampaigns(businessId: string) {
  return db.campaign.updateMany({ where: { businessId, isTrial: true, status: "ACTIVE" }, data: { status: "ENDED" } });
}

/** Confirma o pagamento de uma fatura (webhook do gateway, ou botão de simulação). */
export async function markInvoicePaid(invoiceId: string, now = new Date()) {
  const invoice = await db.invoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { subscription: { include: { business: true } } } });
  if (invoice.status === "PAID") return;
  const sub = invoice.subscription;
  const q = quote(sub.desiredPlan as PlanId, sub.business.niche as NicheId);
  await db.$transaction([
    db.invoice.update({ where: { id: invoiceId }, data: { status: "PAID", paidAt: now } }),
    db.subscription.update({ where: { id: sub.id }, data: activationData(sub.desiredPlan as PlanId, q.monthlyFeeCents, q.mediaBudgetCents, now) }),
    endTrialCampaigns(sub.businessId),
  ]);
}

export async function cancelSubscription(businessId: string) {
  await db.$transaction([
    db.subscription.update({ where: { businessId }, data: { status: "CANCELED" } }),
    db.campaign.updateMany({ where: { businessId, status: "ACTIVE" }, data: { status: "PAUSED" } }),
  ]);
}

export function isUpgrade(from: PlanId, to: PlanId) {
  return PLAN_ORDER.indexOf(to) > PLAN_ORDER.indexOf(from);
}

/** Dias restantes do teste (0 quando acabou). */
export function trialDaysLeft(trialEndsAt: Date | null, now = new Date()) {
  if (!trialEndsAt) return 0;
  return Math.max(0, Math.ceil((trialEndsAt.getTime() - now.getTime()) / 86400000));
}

/** Ação do administrador: estende o teste grátis. */
export async function extendTrial(businessId: string, days: number, now = new Date()) {
  const sub = await db.subscription.findUniqueOrThrow({ where: { businessId } });
  if (sub.status !== "TRIALING") throw new BillingError("Só dá para estender quem está em teste.");
  const base = sub.trialEndsAt && sub.trialEndsAt > now ? sub.trialEndsAt : now;
  await db.subscription.update({ where: { businessId }, data: { trialEndsAt: addDays(base, days) } });
}

/** Ação do administrador: reativa uma assinatura cancelada (cobra no próximo ciclo). */
export async function reactivateSubscription(businessId: string, now = new Date()) {
  await db.subscription.update({ where: { businessId }, data: { status: "ACTIVE", currentPeriodEnd: addDays(now, 30) } });
}
