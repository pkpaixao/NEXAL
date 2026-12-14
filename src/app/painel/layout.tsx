import Link from "next/link";
import { Logo } from "@/components/logo";
import { Badge, ButtonLink } from "@/components/ui";
import { logoutAction } from "../actions-auth";
import { requireBusiness } from "@/lib/auth";
import { formatBRL } from "@/lib/domain/money";
import { getPlan } from "@/lib/domain/plans";
import { trialDaysLeft } from "@/lib/services/billing";
import { endExpiredTrialCampaigns } from "@/lib/services/campaigns";
import { db } from "@/lib/db";
import { PanelNav } from "./nav";

export default async function PanelLayout({ children }: LayoutProps<"/painel">) {
  const { user, business } = await requireBusiness();
  const sub = business.subscription!;
  const plan = getPlan(sub.plan);
  const daysLeft = trialDaysLeft(sub.trialEndsAt);
  const trialOver = sub.status === "TRIALING" && daysLeft === 0;
  if (trialOver) await endExpiredTrialCampaigns(business.id);

  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const spent = await db.metricDaily.aggregate({ where: { campaign: { businessId: business.id }, date: { gte: monthStart } }, _sum: { spendCents: true } });
  const spentCents = spent._sum.spendCents ?? 0;
  const pct = Math.min(100, Math.round((spentCents / Math.max(1, sub.mediaBudgetCents)) * 100));

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col gap-6 border-b border-line bg-white px-5 py-6 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r md:py-7">
        <Link href="/painel" className="px-2" aria-label="NEXAL, visão geral">
          <Logo size={28} />
        </Link>
        <PanelNav />
        <div className="mt-auto hidden flex-col gap-2.5 rounded-xl border border-line bg-canvas p-4 md:flex">
          <div className="flex items-center gap-2">
            <Badge tone={sub.status === "ACTIVE" ? "purple" : sub.status === "TRIALING" ? "green" : "amber"}>
              {sub.status === "TRIALING" ? "Teste grátis" : plan.name}
            </Badge>
          </div>
          <span className="text-sm leading-5">
            Verba do mês: {formatBRL(spentCents)} de {formatBRL(sub.mediaBudgetCents)}
          </span>
          <div className="h-2 overflow-hidden rounded-full bg-soft">
            <div className="h-2 rounded-full bg-brand-gradient" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="hidden flex-col gap-1 px-2 text-sm md:flex">
          <span className="font-semibold">{user.name}</span>
          <span className="truncate text-muted">{business.name}</span>
          <form action={logoutAction}>
            <button className="mt-1 cursor-pointer text-[13px] font-semibold text-brand hover:underline">Sair</button>
          </form>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        {sub.status === "TRIALING" && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-night-gradient px-6 py-3 text-sm text-white md:px-10">
            <span>
              {trialOver
                ? "Seu teste grátis acabou. Escolha um plano para manter os anúncios no ar."
                : `Teste grátis: faltam ${daysLeft} dia${daysLeft === 1 ? "" : "s"}. A verba do anúncio é por nossa conta.`}
            </span>
            <ButtonLink href="/painel/plano" variant="primary" className="min-h-9 px-4 text-sm">
              Escolher plano
            </ButtonLink>
          </div>
        )}
        {sub.status === "CANCELED" && (
          <div className="bg-warn-50 px-6 py-3 text-sm text-warn md:px-10">Assinatura cancelada. Seus anúncios estão pausados.</div>
        )}
        <main className="flex flex-col gap-7 px-6 py-8 md:px-10">{children}</main>
      </div>
    </div>
  );
}
