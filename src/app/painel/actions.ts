"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { requireBusiness } from "@/lib/auth";
import { db } from "@/lib/db";
import { getAdsPlatform } from "@/lib/integrations/ads";
import { BillingError, cancelSubscription, choosePlan, markInvoicePaid } from "@/lib/services/billing";
import { CampaignError, launchMetaCampaign, setCampaignStatus, syncCampaignMetrics } from "@/lib/services/campaigns";

export type ActionResult = { error?: string; ok?: string } | undefined;

const OAUTH_COOKIE = "nexal_oauth_state";

/** Início do login oficial do Meta: gera o state anti-CSRF e redireciona. */
export async function startMetaConnection() {
  await requireBusiness();
  const state = randomBytes(16).toString("hex");
  (await cookies()).set(OAUTH_COOKIE, state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600, secure: process.env.NODE_ENV === "production" });
  redirect(getAdsPlatform("META").authorizeUrl(state));
}

/** Conclui a conexão: chamado pelo callback real ou pela tela de autorização simulada. */
export async function finishMetaConnection(code: string, state: string) {
  const { business } = await requireBusiness();
  const jar = await cookies();
  const expected = jar.get(OAUTH_COOKIE)?.value;
  jar.delete(OAUTH_COOKIE);
  if (!expected || expected !== state) throw new Error("Sessão de autorização expirada. Tente conectar de novo.");
  const account = await getAdsPlatform("META").completeAuthorization(code);
  await db.adAccountConnection.upsert({
    where: { businessId_platform: { businessId: business.id, platform: "META" } },
    create: { businessId: business.id, platform: "META", ...account, status: "CONNECTED" },
    update: { ...account, status: "CONNECTED", connectedAt: new Date() },
  });
}

export async function approveSimulatedConnection(formData: FormData) {
  await finishMetaConnection(String(formData.get("code")), String(formData.get("state")));
  redirect("/painel/campanhas?conectado=1");
}

export async function launchCampaignAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { business } = await requireBusiness();
  const objective = formData.get("objective") === "WHATSAPP" ? "WHATSAPP" : "TRAFFIC";
  try {
    const campaign = await launchMetaCampaign(business.id, { objective });
    await syncCampaignMetrics(campaign.id, { force: true });
  } catch (e) {
    if (e instanceof CampaignError) return { error: e.message };
    throw e;
  }
  revalidatePath("/painel", "layout");
  return { ok: "Campanha criada e publicada no Meta." };
}

export async function setCampaignStatusAction(formData: FormData) {
  const { business } = await requireBusiness();
  const id = String(formData.get("campaignId"));
  const status = formData.get("status") === "ACTIVE" ? "ACTIVE" : "PAUSED";
  try {
    await setCampaignStatus(business.id, id, status);
  } catch (e) {
    if (e instanceof CampaignError) redirect(`/painel/campanhas?erro=${encodeURIComponent(e.message)}`);
    throw e;
  }
  revalidatePath("/painel", "layout");
}

export async function choosePlanAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const { business } = await requireBusiness();
  const plan = String(formData.get("plan"));
  const method = formData.get("method") === "CARD" ? "CARD" : "PIX";
  try {
    const { paid } = await choosePlan(business.id, plan, method);
    revalidatePath("/painel", "layout");
    return { ok: paid ? "Pagamento aprovado. Seu plano está ativo." : "Cobrança Pix gerada. O plano ativa assim que o pagamento cair." };
  } catch (e) {
    if (e instanceof BillingError) return { error: e.message };
    throw e;
  }
}

/** Só existe enquanto o gateway é simulado: faz o papel do webhook de pagamento. */
export async function simulatePixPaymentAction(formData: FormData) {
  const { business } = await requireBusiness();
  const invoiceId = String(formData.get("invoiceId"));
  const invoice = await db.invoice.findFirst({ where: { id: invoiceId, subscription: { businessId: business.id } } });
  if (!invoice) return;
  await markInvoicePaid(invoice.id);
  revalidatePath("/painel", "layout");
}

export async function cancelSubscriptionAction() {
  const { business } = await requireBusiness();
  await cancelSubscription(business.id);
  revalidatePath("/painel", "layout");
}
