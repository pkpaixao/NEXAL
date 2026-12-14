import "server-only";
import { db } from "../db";
import { startOfUtcDay } from "../integrations/ads/simulated";

export type DashboardData = {
  days: number;
  totals: Totals;
  previous: Totals;
  byDay: { date: Date; clicks: number }[];
  byArea: { area: string; clicks: number }[];
  campaigns: { id: string; name: string; platform: string; objective: string; status: string; clicks: number; spendCents: number }[];
  spendThisMonthCents: number;
  /** Hoje até agora (dia UTC corrente). */
  today: Totals;
  /** Última leitura de métricas na plataforma. */
  lastSyncedAt: Date | null;
};

export type Totals = { reach: number; impressions: number; clicks: number; spendCents: number; conversations: number; cpcCents: number | null };

function totalsOf(rows: { reach: number; impressions: number; clicks: number; spendCents: number; conversations: number }[]): Totals {
  const t = rows.reduce(
    (acc, r) => ({
      reach: acc.reach + r.reach,
      impressions: acc.impressions + r.impressions,
      clicks: acc.clicks + r.clicks,
      spendCents: acc.spendCents + r.spendCents,
      conversations: acc.conversations + r.conversations,
    }),
    { reach: 0, impressions: 0, clicks: 0, spendCents: 0, conversations: 0 },
  );
  return { ...t, cpcCents: t.clicks > 0 ? Math.round(t.spendCents / t.clicks) : null };
}

/** Variação percentual entre períodos (null quando não há base de comparação). */
export function delta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return (current - previous) / previous;
}

export async function getDashboard(businessId: string, days: 7 | 30, now = new Date()): Promise<DashboardData> {
  const end = startOfUtcDay(now);
  const from = new Date(end.getTime() - (days - 1) * 86400000);
  const prevFrom = new Date(from.getTime() - days * 86400000);

  const [rows, prevRows, areaRows, campaigns, monthRows] = await Promise.all([
    db.metricDaily.findMany({ where: { campaign: { businessId }, date: { gte: from, lte: end } } }),
    db.metricDaily.findMany({ where: { campaign: { businessId }, date: { gte: prevFrom, lt: from } } }),
    db.metricArea.groupBy({ by: ["area"], where: { campaign: { businessId }, date: { gte: from, lte: end } }, _sum: { clicks: true } }),
    db.campaign.findMany({ where: { businessId }, orderBy: { createdAt: "desc" } }),
    db.metricDaily.aggregate({
      where: { campaign: { businessId }, date: { gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)) } },
      _sum: { spendCents: true },
    }),
  ]);

  const byDayMap = new Map<number, number>();
  for (let i = 0; i < days; i++) byDayMap.set(from.getTime() + i * 86400000, 0);
  for (const r of rows) byDayMap.set(r.date.getTime(), (byDayMap.get(r.date.getTime()) ?? 0) + r.clicks);

  const perCampaign = new Map<string, { clicks: number; spendCents: number }>();
  for (const r of rows) {
    const c = perCampaign.get(r.campaignId) ?? { clicks: 0, spendCents: 0 };
    c.clicks += r.clicks;
    c.spendCents += r.spendCents;
    perCampaign.set(r.campaignId, c);
  }

  return {
    days,
    totals: totalsOf(rows),
    previous: totalsOf(prevRows),
    byDay: [...byDayMap.entries()].map(([t, clicks]) => ({ date: new Date(t), clicks })),
    byArea: areaRows
      .map((a) => ({ area: a.area, clicks: a._sum.clicks ?? 0 }))
      .sort((a, b) => b.clicks - a.clicks),
    campaigns: campaigns.map((c) => ({
      id: c.id,
      name: c.name,
      platform: c.platform,
      objective: c.objective,
      status: c.status,
      clicks: perCampaign.get(c.id)?.clicks ?? 0,
      spendCents: perCampaign.get(c.id)?.spendCents ?? 0,
    })),
    spendThisMonthCents: monthRows._sum.spendCents ?? 0,
    today: totalsOf(rows.filter((r) => r.date.getTime() === end.getTime())),
    lastSyncedAt: campaigns.reduce<Date | null>((latest, c) => (c.lastSyncedAt && (!latest || c.lastSyncedAt > latest) ? c.lastSyncedAt : latest), null),
  };
}

/** Cliques e gasto por dia somando todos os clientes (painel administrativo). */
export async function getNetworkDaily(days: number, now = new Date()) {
  const end = startOfUtcDay(now);
  const from = new Date(end.getTime() - (days - 1) * 86400000);
  const rows = await db.metricDaily.groupBy({ by: ["date"], where: { date: { gte: from, lte: end } }, _sum: { clicks: true, spendCents: true, reach: true, conversations: true } });
  const map = new Map(rows.map((r) => [r.date.getTime(), r._sum]));
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(from.getTime() + i * 86400000);
    const r = map.get(date.getTime());
    return { date, clicks: r?.clicks ?? 0, spendCents: r?.spendCents ?? 0, reach: r?.reach ?? 0, conversations: r?.conversations ?? 0 };
  });
}
