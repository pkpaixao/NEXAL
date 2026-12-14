import "server-only";
import { db } from "../db";
import { contributionMargin } from "../domain/pricing";

/** Visão interna do NEXAL: clientes, planos, gasto de mídia e margem por cliente. */
export async function getAdminOverview(now = new Date()) {
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const businesses = await db.business.findMany({
    include: {
      owner: { select: { name: true, email: true } },
      subscription: { include: { invoices: { where: { status: { in: ["PENDING", "OVERDUE"] } }, select: { id: true } } } },
      campaigns: { select: { id: true, status: true, isTrial: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const spend = await db.metricDaily.groupBy({ by: ["campaignId"], where: { date: { gte: monthStart } }, _sum: { spendCents: true, clicks: true } });
  const spendByCampaign = new Map(spend.map((s) => [s.campaignId, s._sum]));

  const rows = businesses.map((b) => {
    const sub = b.subscription;
    let mediaCents = 0;
    let trialMediaCents = 0;
    let clicks = 0;
    for (const c of b.campaigns) {
      const s = spendByCampaign.get(c.id);
      mediaCents += s?.spendCents ?? 0;
      clicks += s?.clicks ?? 0;
      if (c.isTrial) trialMediaCents += s?.spendCents ?? 0;
    }
    const paying = sub?.status === "ACTIVE";
    const chargeCents = paying ? sub.monthlyFeeCents + (sub.billingModel === "ALL_INCLUSIVE" ? sub.mediaBudgetCents : 0) : 0;
    // A mídia é custo do NEXAL no teste grátis e no modelo de preço único.
    const nexalMediaCost = trialMediaCents + (sub?.billingModel === "ALL_INCLUSIVE" ? mediaCents - trialMediaCents : 0);
    const { marginCents } = paying ? contributionMargin(chargeCents, nexalMediaCost) : { marginCents: -nexalMediaCost };
    return {
      id: b.id,
      name: b.name,
      owner: b.owner.name,
      email: b.owner.email,
      niche: b.niche,
      plan: sub?.plan ?? "—",
      desiredPlan: sub?.desiredPlan ?? "—",
      status: sub?.status ?? "—",
      chargeCents,
      mediaCents,
      clicks,
      activeCampaigns: b.campaigns.filter((c) => c.status === "ACTIVE").length,
      marginCents,
      createdAt: b.createdAt,
      city: b.city,
      trialEndsAt: sub?.trialEndsAt ?? null,
      openInvoices: sub?.invoices.length ?? 0,
    };
  });

  return {
    rows,
    totals: {
      clients: rows.length,
      paying: rows.filter((r) => r.status === "ACTIVE").length,
      trialing: rows.filter((r) => r.status === "TRIALING").length,
      mrrCents: rows.reduce((s, r) => s + r.chargeCents, 0),
      mediaCents: rows.reduce((s, r) => s + r.mediaCents, 0),
      marginCents: rows.reduce((s, r) => s + r.marginCents, 0),
    },
  };
}

/** Tudo de um cliente para a página de detalhe do painel administrativo. */
export async function getClientDetail(businessId: string) {
  return db.business.findUnique({
    where: { id: businessId },
    include: {
      owner: { select: { name: true, email: true, createdAt: true } },
      subscription: { include: { invoices: { orderBy: { createdAt: "desc" } } } },
      connections: true,
      campaigns: { orderBy: { createdAt: "desc" } },
    },
  });
}
