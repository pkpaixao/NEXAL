import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { formatBRL } from "@/lib/domain/money";
import { NICHE_LIST } from "@/lib/domain/niches";
import { PLAN_LIST, TRIAL } from "@/lib/domain/plans";
import { currentBillingModel, quote } from "@/lib/domain/pricing";
import { SignupForm, type NicheOption, type PlanOption } from "./signup-form";

export const metadata: Metadata = { title: "Cadastro e teste grátis" };

export default async function SignupPage({ searchParams }: PageProps<"/cadastro">) {
  const params = await searchParams;
  const model = currentBillingModel();
  const niches: NicheOption[] = NICHE_LIST.map((n) => {
    const areas = n.areaOptions.map((a) => ({ key: `${a.type}:${a.radiusKm ?? ""}`, type: a.type, label: a.label, radiusKm: a.radiusKm }));
    const def = areas.find((a) => a.type === n.defaultArea && (a.type !== "RADIUS" || a.radiusKm === n.defaultRadiusKm)) ?? areas[0];
    return { id: n.id, label: n.label, areaHelp: n.areaHelp, areas, defaultAreaKey: def.key };
  });
  const plans: PlanOption[] = PLAN_LIST.map((p) => ({
    id: p.id,
    name: p.name,
    byNiche: Object.fromEntries(
      NICHE_LIST.map((n) => {
        const q = quote(p.id, n.id, model);
        return [n.id, { fee: formatBRL(q.monthlyFeeCents), media: formatBRL(q.mediaBudgetCents), charge: formatBRL(q.chargeCents) }];
      }),
    ),
  }));
  const plano = typeof params.plano === "string" && plans.some((p) => p.id === params.plano) ? params.plano : "PLATINUM";
  const nicho = typeof params.nicho === "string" && niches.some((n) => n.id === params.nicho) ? params.nicho : "FOOD";

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
        <Link href="/" aria-label="NEXAL, voltar ao início">
          <Logo />
        </Link>
        <span className="text-sm text-muted">
          Já tem conta?{" "}
          <Link href="/entrar" className="font-semibold text-brand">
            Entrar
          </Link>
        </span>
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-20">
        <SignupForm
          niches={niches}
          plans={plans}
          initialPlan={plano}
          initialNiche={nicho}
          mediaPaidBy={model === "MONTHLY_PLUS_MEDIA" ? "CLIENT" : "NEXAL"}
          trialMedia={formatBRL(TRIAL.mediaBudgetCents)}
        />
      </main>
    </div>
  );
}
