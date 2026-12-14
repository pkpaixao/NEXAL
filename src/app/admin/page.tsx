import Link from "next/link";
import type { Metadata } from "next";
import { SubscriptionBadge } from "@/components/admin-status";
import { LiveRefresh } from "@/components/live-refresh";
import { Card } from "@/components/ui";
import { db } from "@/lib/db";
import { formatBRL, formatInt } from "@/lib/domain/money";
import { currentBillingModel } from "@/lib/domain/pricing";
import { trialDaysLeft } from "@/lib/services/billing";
import { syncCampaignMetrics } from "@/lib/services/campaigns";
import { getAdminOverview } from "@/lib/services/admin";
import { getNetworkDaily } from "@/lib/services/metrics";

export const metadata: Metadata = { title: "Painel administrativo" };

export default async function AdminHome() {
  // Atualiza as métricas que estão há mais de 5 minutos sem leitura.
  const campaigns = await db.campaign.findMany({ where: { status: "ACTIVE", externalId: { not: null } }, select: { id: true } });
  for (const c of campaigns) await syncCampaignMetrics(c.id).catch(() => undefined);

  const [{ rows, totals }, daily, lastSync] = await Promise.all([
    getAdminOverview(),
    getNetworkDaily(30),
    db.campaign.aggregate({ _max: { lastSyncedAt: true } }),
  ]);
  const model = currentBillingModel();
  const today = daily[daily.length - 1];
  const maxDay = Math.max(1, ...daily.map((d) => d.clicks));

  const attention = [
    ...rows
      .filter((r) => r.status === "TRIALING" && trialDaysLeft(r.trialEndsAt) <= 2)
      .map((r) => ({ id: r.id, name: r.name, text: trialDaysLeft(r.trialEndsAt) === 0 ? "Teste grátis acabou sem plano escolhido" : `Teste acaba em ${trialDaysLeft(r.trialEndsAt)} dia(s)` })),
    ...rows.filter((r) => r.openInvoices > 0).map((r) => ({ id: r.id, name: r.name, text: `${r.openInvoices} fatura(s) aguardando pagamento` })),
    ...rows.filter((r) => r.status === "ACTIVE" && r.activeCampaigns === 0).map((r) => ({ id: r.id, name: r.name, text: "Pagante sem campanha no ar" })),
  ];
  const top = [...rows].sort((a, b) => b.clicks - a.clicks).slice(0, 5);

  const tiles = [
    { label: "Clientes", value: formatInt(totals.clients), note: `${totals.paying} pagantes · ${totals.trialing} em teste` },
    { label: "Receita mensal (MRR)", value: formatBRL(totals.mrrCents), note: model === "MONTHLY_PLUS_MEDIA" ? "Só mensalidades; a mídia é paga pelo cliente" : "Preço único com mídia" },
    { label: "Mídia veiculada no mês", value: formatBRL(totals.mediaCents), note: "Soma de todas as contas" },
    { label: "Margem de contribuição", value: formatBRL(totals.marginCents), note: "Menos ferramentas, suporte, gateway e mídia dos testes" },
  ];

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-[28px] font-semibold leading-9">Visão geral de todos os clientes</h1>
        <LiveRefresh lastSyncedAt={lastSync._max.lastSyncedAt?.toISOString() ?? null} />
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {tiles.map((t, i) => (
          <div key={t.label} className={i === 0 ? "flex flex-col gap-2 rounded-2xl bg-night-gradient p-5 text-white shadow-glow" : "flex flex-col gap-2 rounded-2xl border border-line bg-white p-5"}>
            <span className={i === 0 ? "text-[13px] font-semibold text-white/80" : "text-[13px] font-semibold text-muted"}>{t.label}</span>
            <span className="font-display text-3xl font-bold">{t.value}</span>
            <span className={i === 0 ? "text-xs text-white/70" : "text-xs text-muted"}>{t.note}</span>
          </div>
        ))}
      </div>

      <section aria-label="Hoje até agora, todos os clientes" className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl border border-line bg-white px-6 py-4">
        <span className="font-display text-base font-semibold">Hoje até agora, todos os clientes</span>
        {[
          ["Alcance", formatInt(today.reach)],
          ["Cliques", formatInt(today.clicks)],
          ["Investido", formatBRL(today.spendCents, { decimals: true })],
          ["Conversas", formatInt(today.conversations)],
        ].map(([label, value]) => (
          <span key={label} className="flex items-baseline gap-2 text-sm">
            <span className="text-muted">{label}</span>
            <span className="font-display text-lg font-bold">{value}</span>
          </span>
        ))}
      </section>

      <div className="flex flex-wrap gap-4">
        <Card className="flex min-w-0 flex-[2_1_520px] flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Cliques por dia, todos os clientes</h2>
            <span className="text-[13px] text-muted">Últimos 30 dias · {formatInt(daily.reduce((s, d) => s + d.clicks, 0))} cliques</span>
          </div>
          <div className="flex h-48 items-end gap-1 border-b border-line px-1" role="img" aria-label="Gráfico de cliques por dia de todos os clientes nos últimos 30 dias">
            {daily.map((d, i) => (
              <div
                key={d.date.toISOString()}
                title={`${d.date.toLocaleDateString("pt-BR", { timeZone: "UTC" })}: ${d.clicks} cliques`}
                className={i === daily.length - 1 ? "min-w-0 flex-1 rounded-t-md bg-[linear-gradient(180deg,#C026D3_0%,#7C3AED_100%)] opacity-70" : "min-w-0 flex-1 rounded-t-md bg-[#C4B5FD]"}
                style={{ height: `${Math.round((d.clicks / maxDay) * 176)}px` }}
              />
            ))}
          </div>
          <div className="flex gap-1 px-1 text-xs text-muted" aria-hidden="true">
            {daily.map((d, i) => (
              <span key={d.date.toISOString()} className="min-w-0 flex-1 text-center">
                {i === daily.length - 1 ? "Hoje" : i % 5 === 0 ? d.date.getUTCDate() : ""}
              </span>
            ))}
          </div>
        </Card>

        <Card className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <h2 className="font-display text-lg font-semibold">Precisa de atenção</h2>
          {attention.length === 0 ? (
            <p className="text-sm text-muted">Nada pendente agora.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-soft">
              {attention.map((a, i) => (
                <li key={`${a.id}-${i}`} className="py-3">
                  <Link href={`/admin/clientes/${a.id}`} className="flex flex-col gap-0.5 hover:text-brand">
                    <span className="font-semibold">{a.name}</span>
                    <span className="text-[13px] text-muted">{a.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Clientes com mais cliques no mês</h2>
          <Link href="/admin/clientes" className="text-sm font-semibold text-brand">
            Ver todos os clientes
          </Link>
        </div>
        <ul className="flex flex-col divide-y divide-soft">
          {top.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/clientes/${r.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-brand">
                <span className="flex items-center gap-3">
                  <span className="font-semibold">{r.name}</span>
                  <SubscriptionBadge status={r.status} />
                </span>
                <span className="text-sm text-muted">
                  {formatInt(r.clicks)} cliques · {formatBRL(r.mediaCents)} de mídia
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
