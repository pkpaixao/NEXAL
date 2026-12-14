import type { Metadata } from "next";
import { Badge, Button, Card, PageTitle, SimulatedNotice } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatBRL } from "@/lib/domain/money";
import { getNiche, type NicheId } from "@/lib/domain/niches";
import { getPlan, PLAN_LIST } from "@/lib/domain/plans";
import { currentBillingModel, quote } from "@/lib/domain/pricing";
import { getPaymentGateway } from "@/lib/integrations/payments";
import { trialDaysLeft } from "@/lib/services/billing";
import { cancelSubscriptionAction, simulatePixPaymentAction } from "../actions";
import { ChoosePlanForm, type PlanCard } from "./choose-plan-form";

export const metadata: Metadata = { title: "Plano e cobrança" };

const STATUS = {
  TRIALING: { tone: "green" as const, label: "Teste grátis" },
  ACTIVE: { tone: "purple" as const, label: "Ativo" },
  PAST_DUE: { tone: "amber" as const, label: "Pagamento pendente" },
  CANCELED: { tone: "red" as const, label: "Cancelado" },
};

const INVOICE = {
  PENDING: { tone: "amber" as const, label: "Aguardando" },
  PAID: { tone: "green" as const, label: "Paga" },
  OVERDUE: { tone: "red" as const, label: "Vencida" },
  CANCELED: { tone: "gray" as const, label: "Cancelada" },
};

export default async function PlanPage() {
  const { business } = await requireBusiness();
  const sub = business.subscription!;
  const model = currentBillingModel();
  const niche = getNiche(business.niche);
  const invoices = await db.invoice.findMany({ where: { subscriptionId: sub.id }, orderBy: { createdAt: "desc" } });
  const simulated = getPaymentGateway().simulated;
  const status = STATUS[sub.status as keyof typeof STATUS] ?? STATUS.ACTIVE;

  const cards: PlanCard[] = PLAN_LIST.map((p) => {
    const q = quote(p.id, business.niche as NicheId, model);
    return {
      id: p.id,
      name: p.name,
      price: formatBRL(q.chargeCents),
      media: formatBRL(q.mediaBudgetCents),
      highlights: p.highlights.slice(0, 4),
      current: sub.status === "ACTIVE" && sub.plan === p.id,
    };
  });

  return (
    <>
      <PageTitle title="Plano e cobrança" />
      {simulated && <SimulatedNotice>Pagamentos simulados: nenhuma cobrança real é feita. O gateway (Asaas ou Pagar.me) entra quando houver conta PJ.</SimulatedNotice>}

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-semibold">{sub.status === "TRIALING" ? "Teste grátis (Gold)" : `Plano ${getPlan(sub.plan).name}`}</h2>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <p className="text-sm text-muted">
            {sub.status === "TRIALING"
              ? `Faltam ${trialDaysLeft(sub.trialEndsAt)} dia(s). Plano escolhido para depois: ${getPlan(sub.desiredPlan).name}.`
              : sub.status === "ACTIVE"
                ? `${formatBRL(sub.monthlyFeeCents)}/mês · nicho ${niche.label.toLowerCase()} · renova em ${sub.currentPeriodEnd?.toLocaleDateString("pt-BR")}`
                : "Escolha um plano abaixo para voltar a anunciar."}
          </p>
        </div>
        {sub.status === "ACTIVE" && (
          <form action={cancelSubscriptionAction}>
            <Button type="submit" variant="danger">
              Cancelar assinatura
            </Button>
          </form>
        )}
      </Card>

      <Card className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-lg font-semibold">{sub.status === "ACTIVE" ? "Mudar de plano" : "Escolher plano"}</h2>
          <p className="text-sm text-muted">Preços para o nicho {niche.label.toLowerCase()}.</p>
        </div>
        <ChoosePlanForm plans={cards} initial={sub.status === "ACTIVE" ? sub.plan : sub.desiredPlan} mediaPaidBy={model === "MONTHLY_PLUS_MEDIA" ? "CLIENT" : "NEXAL"} simulated={simulated} />
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-semibold">Faturas</h2>
        {invoices.length === 0 ? (
          <p className="text-sm text-muted">Nenhuma fatura ainda. O teste grátis não gera cobrança.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-soft">
            {invoices.map((inv) => {
              const s = INVOICE[inv.status as keyof typeof INVOICE] ?? INVOICE.PENDING;
              return (
                <li key={inv.id} className="flex flex-col gap-3 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold">{inv.description}</span>
                      <span className="text-[13px] text-muted">
                        {inv.method === "CARD" ? "Cartão" : "Pix"} · vence {inv.dueDate.toLocaleDateString("pt-BR")}
                        {inv.paidAt && ` · paga em ${inv.paidAt.toLocaleDateString("pt-BR")}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{formatBRL(inv.amountCents, { decimals: true })}</span>
                      <Badge tone={s.tone}>{s.label}</Badge>
                    </div>
                  </div>
                  {inv.status === "PENDING" && inv.pixCopyPaste && (
                    <div className="flex flex-col gap-2 rounded-xl bg-canvas p-4">
                      <span className="text-xs font-semibold text-muted">Pix copia e cola</span>
                      <code className="break-all text-xs">{inv.pixCopyPaste}</code>
                      {simulated && (
                        <form action={simulatePixPaymentAction}>
                          <input type="hidden" name="invoiceId" value={inv.id} />
                          <Button type="submit" variant="ghost" className="min-h-9 px-3.5 text-sm">
                            Simular pagamento do Pix
                          </Button>
                        </form>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
