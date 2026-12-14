import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SubscriptionBadge } from "@/components/admin-status";
import { DashboardView } from "@/components/dashboard-view";
import { StatusBadge } from "@/components/status-badge";
import { Badge, Button, Card } from "@/components/ui";
import { formatBRL } from "@/lib/domain/money";
import { describeArea, getNiche } from "@/lib/domain/niches";
import { getPlan } from "@/lib/domain/plans";
import { getAdsPlatform } from "@/lib/integrations/ads";
import { trialDaysLeft } from "@/lib/services/billing";
import { getClientDetail } from "@/lib/services/admin";
import { syncBusinessMetrics } from "@/lib/services/campaigns";
import { getDashboard } from "@/lib/services/metrics";
import { adminCancel, adminExtendTrial, adminMarkInvoicePaid, adminReactivate, adminSetCampaignStatus, adminSyncNow } from "../../actions";

export const metadata: Metadata = { title: "Cliente" };

const INVOICE: Record<string, { tone: "amber" | "green" | "red" | "gray"; label: string }> = {
  PENDING: { tone: "amber", label: "Aguardando" },
  PAID: { tone: "green", label: "Paga" },
  OVERDUE: { tone: "red", label: "Vencida" },
  CANCELED: { tone: "gray", label: "Cancelada" },
};

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

export default async function ClientDetailPage({ params, searchParams }: PageProps<"/admin/clientes/[id]">) {
  const { id } = await params;
  const query = await searchParams;
  const days = query.dias === "30" ? 30 : 7;
  const exists = await getClientDetail(id);
  if (!exists) notFound();
  await syncBusinessMetrics(id).catch(() => undefined);
  const [b, data] = await Promise.all([getClientDetail(id), getDashboard(id, days)]);
  if (!b) notFound();
  const sub = b.subscription;
  const meta = b.connections.find((c) => c.platform === "META");
  const hidden = <input type="hidden" name="businessId" value={b.id} />;
  const path = `/admin/clientes/${b.id}`;

  return (
    <>
      <Link href="/admin/clientes" className="text-sm font-semibold text-brand">
        ← Todos os clientes
      </Link>

      {typeof query.ok === "string" && <p className="rounded-xl bg-grow-50 px-4 py-3 text-sm font-medium text-grow-dark">{query.ok}</p>}
      {typeof query.erro === "string" && <p className="rounded-xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger">{query.erro}</p>}

      <div className="flex flex-wrap gap-4">
        <Card className="flex min-w-0 flex-[2_1_480px] flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-semibold">{b.name}</h1>
            {sub && <SubscriptionBadge status={sub.status} />}
          </div>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Info label="Dono">
              {b.owner.name}
              <br />
              <span className="text-muted">{b.owner.email}</span>
            </Info>
            <Info label="WhatsApp e Instagram">
              {b.whatsapp}
              <br />
              <span className="text-muted">{b.instagram || "sem Instagram"}</span>
            </Info>
            <Info label="Endereço">
              {b.address}, {b.neighborhood}
              <br />
              <span className="text-muted">
                {b.city} · {b.state}
              </span>
            </Info>
            <Info label="Nicho">{getNiche(b.niche).label}</Info>
            <Info label="Área dos anúncios">{describeArea(b.areaType, b.radiusKm, b.neighborhood, b.city)}</Info>
            <Info label="Conta do Meta">{meta ? `${meta.accountName} · ${meta.externalAccountId}` : "Não conectada"}</Info>
            <Info label="Cliente desde">{b.createdAt.toLocaleDateString("pt-BR")}</Info>
          </dl>
        </Card>

        <Card className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <h2 className="font-display text-lg font-semibold">Assinatura</h2>
          {sub ? (
            <>
              <dl className="flex flex-col gap-3">
                <Info label="Plano">
                  {sub.status === "TRIALING" ? `Teste no Gold, quer ${getPlan(sub.desiredPlan).name}` : getPlan(sub.plan).name}
                </Info>
                <Info label="Mensalidade">{formatBRL(sub.monthlyFeeCents)}/mês</Info>
                <Info label="Verba de mídia">{formatBRL(sub.mediaBudgetCents)}/mês</Info>
                {sub.status === "TRIALING" && <Info label="Teste">{trialDaysLeft(sub.trialEndsAt) === 0 ? "Acabou" : `Faltam ${trialDaysLeft(sub.trialEndsAt)} dia(s)`}</Info>}
                {sub.status === "ACTIVE" && sub.currentPeriodEnd && <Info label="Renova em">{sub.currentPeriodEnd.toLocaleDateString("pt-BR")}</Info>}
              </dl>
              <div className="flex flex-wrap gap-2">
                {sub.status === "TRIALING" && (
                  <form action={adminExtendTrial}>
                    {hidden}
                    <Button type="submit" variant="ghost" className="min-h-9 px-3.5 text-sm">
                      Estender teste 7 dias
                    </Button>
                  </form>
                )}
                {sub.status === "CANCELED" ? (
                  <form action={adminReactivate}>
                    {hidden}
                    <Button type="submit" variant="ghost" className="min-h-9 px-3.5 text-sm">
                      Reativar assinatura
                    </Button>
                  </form>
                ) : (
                  <form action={adminCancel}>
                    {hidden}
                    <Button type="submit" variant="danger" className="min-h-9 px-3.5 text-sm">
                      Cancelar assinatura
                    </Button>
                  </form>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">Sem assinatura.</p>
          )}
        </Card>
      </div>

      {data.campaigns.length > 0 ? (
        <DashboardView data={data} eyebrow="O que o cliente vê no painel dele" title={`Resultados dos últimos ${days} dias`} periodHref={(d) => (d === 7 ? path : `${path}?dias=30`)} simulated={getAdsPlatform("META").simulated} />
      ) : (
        <Card>
          <p className="text-sm text-muted">Este cliente ainda não publicou campanha.</p>
        </Card>
      )}

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Gerenciar campanhas</h2>
          <form action={adminSyncNow}>
            {hidden}
            <Button type="submit" variant="ghost" className="min-h-9 px-3.5 text-sm">
              Buscar métricas agora
            </Button>
          </form>
        </div>
        {b.campaigns.length === 0 ? (
          <p className="text-sm text-muted">Nenhuma campanha.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-soft">
            {b.campaigns.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div className="flex flex-col gap-1">
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-[13px] text-muted">
                    {formatBRL(c.dailyBudgetCents, { decimals: true })}/dia · ID {c.externalId ?? "—"}
                    {c.lastSyncedAt && ` · última leitura ${c.lastSyncedAt.toLocaleString("pt-BR")}`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={c.status} />
                  {(c.status === "ACTIVE" || c.status === "PAUSED") && (
                    <form action={adminSetCampaignStatus}>
                      {hidden}
                      <input type="hidden" name="campaignId" value={c.id} />
                      <input type="hidden" name="status" value={c.status === "ACTIVE" ? "PAUSED" : "ACTIVE"} />
                      <Button type="submit" variant="ghost" className="min-h-9 px-3.5 text-sm">
                        {c.status === "ACTIVE" ? "Pausar" : "Retomar"}
                      </Button>
                    </form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-semibold">Faturas</h2>
        {!sub || sub.invoices.length === 0 ? (
          <p className="text-sm text-muted">Nenhuma fatura.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-soft">
            {sub.invoices.map((inv) => {
              const s = INVOICE[inv.status] ?? INVOICE.PENDING;
              return (
                <li key={inv.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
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
                    {(inv.status === "PENDING" || inv.status === "OVERDUE") && (
                      <form action={adminMarkInvoicePaid}>
                        {hidden}
                        <input type="hidden" name="invoiceId" value={inv.id} />
                        <Button type="submit" variant="ghost" className="min-h-9 px-3.5 text-sm">
                          Marcar como paga
                        </Button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
