"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { BillingError, cancelSubscription, extendTrial, markInvoicePaid, reactivateSubscription } from "@/lib/services/billing";
import { CampaignError, setCampaignStatus, syncCampaignMetrics } from "@/lib/services/campaigns";

/** Toda ação do painel administrativo confere o papel de admin de novo no servidor. */
async function run(businessId: string, fn: () => Promise<unknown>, okMessage: string) {
  await requireAdmin();
  const path = `/admin/clientes/${businessId}`;
  try {
    await fn();
  } catch (e) {
    if (e instanceof CampaignError || e instanceof BillingError) redirect(`${path}?erro=${encodeURIComponent(e.message)}`);
    throw e;
  }
  revalidatePath("/admin", "layout");
  redirect(`${path}?ok=${encodeURIComponent(okMessage)}`);
}

export async function adminSetCampaignStatus(formData: FormData) {
  const businessId = String(formData.get("businessId"));
  const status = formData.get("status") === "ACTIVE" ? "ACTIVE" : "PAUSED";
  await run(businessId, () => setCampaignStatus(businessId, String(formData.get("campaignId")), status), status === "ACTIVE" ? "Campanha retomada." : "Campanha pausada.");
}

export async function adminSyncNow(formData: FormData) {
  const businessId = String(formData.get("businessId"));
  await run(
    businessId,
    async () => {
      const campaigns = await db.campaign.findMany({ where: { businessId, externalId: { not: null } }, select: { id: true } });
      for (const c of campaigns) await syncCampaignMetrics(c.id, { force: true });
    },
    "Métricas atualizadas agora.",
  );
}

export async function adminMarkInvoicePaid(formData: FormData) {
  const businessId = String(formData.get("businessId"));
  const invoiceId = String(formData.get("invoiceId"));
  await run(
    businessId,
    async () => {
      const invoice = await db.invoice.findFirst({ where: { id: invoiceId, subscription: { businessId } } });
      if (!invoice) throw new BillingError("Fatura não encontrada.");
      await markInvoicePaid(invoice.id);
    },
    "Fatura marcada como paga e plano ativado.",
  );
}

export async function adminExtendTrial(formData: FormData) {
  const businessId = String(formData.get("businessId"));
  await run(businessId, () => extendTrial(businessId, 7), "Teste estendido em 7 dias.");
}

export async function adminCancel(formData: FormData) {
  const businessId = String(formData.get("businessId"));
  await run(businessId, () => cancelSubscription(businessId), "Assinatura cancelada e campanhas pausadas.");
}

export async function adminReactivate(formData: FormData) {
  const businessId = String(formData.get("businessId"));
  await run(businessId, () => reactivateSubscription(businessId), "Assinatura reativada.");
}
