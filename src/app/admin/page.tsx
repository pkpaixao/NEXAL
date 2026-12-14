import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { Badge, Card } from "@/components/ui";
import { logoutAction } from "../actions-auth";
import { requireAdmin } from "@/lib/auth";
import { formatBRL, formatInt } from "@/lib/domain/money";
import { getNiche } from "@/lib/domain/niches";
import { getPlan, isPlanId } from "@/lib/domain/plans";
import { currentBillingModel } from "@/lib/domain/pricing";
import { getAdminOverview } from "@/lib/services/admin";

export const metadata: Metadata = { title: "Painel interno" };

const STATUS: Record<string, { tone: "green" | "purple" | "amber" | "red" | "gray"; label: string }> = {
  TRIALING: { tone: "green", label: "Teste" },
  ACTIVE: { tone: "purple", label: "Pagante" },
  PAST_DUE: { tone: "amber", label: "Pendente" },
  CANCELED: { tone: "red", label: "Cancelado" },
};

export default async function AdminPage() {
  const admin = await requireAdmin();
  const { rows, totals } = await getAdminOverview();
  const model = currentBillingModel();
  const tiles = [
    { label: "Clientes", value: formatInt(totals.clients), note: `${totals.paying} pagantes · ${totals.trialing} em teste` },
    { label: "Receita mensal (MRR)", value: formatBRL(totals.mrrCents), note: model === "MONTHLY_PLUS_MEDIA" ? "Só mensalidades; mídia é paga pelo cliente" : "Preço único com mídia" },
    { label: "Mídia veiculada no mês", value: formatBRL(totals.mediaCents), note: "Soma de todas as contas" },
    { label: "Margem de contribuição", value: formatBRL(totals.marginCents), note: "Menos ferramentas, suporte, gateway e mídia dos testes" },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-7 px-6 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Logo size={28} />
          <Badge tone="purple">Painel interno</Badge>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-muted">{admin.name}</span>
          <form action={logoutAction}>
            <button className="cursor-pointer font-semibold text-brand">Sair</button>
          </form>
        </div>
      </header>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {tiles.map((t, i) => (
          <div key={t.label} className={i === 0 ? "flex flex-col gap-2 rounded-2xl bg-night-gradient p-5 text-white shadow-glow" : "flex flex-col gap-2 rounded-2xl border border-line bg-white p-5"}>
            <span className={i === 0 ? "text-[13px] font-semibold text-white/80" : "text-[13px] font-semibold text-muted"}>{t.label}</span>
            <span className="font-display text-3xl font-bold">{t.value}</span>
            <span className={i === 0 ? "text-xs text-white/70" : "text-xs text-muted"}>{t.note}</span>
          </div>
        ))}
      </div>

      <Card className="flex flex-col gap-4">
        <h1 className="font-display text-xl font-semibold">Clientes</h1>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                {["Negócio", "Nicho", "Plano", "Situação", "Mensalidade", "Mídia no mês", "Cliques no mês", "Campanhas ativas", "Margem"].map((h, i) => (
                  <th key={h} className={`border-b border-line px-3 py-2.5 font-semibold ${i >= 4 ? "text-right" : ""}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const s = STATUS[r.status] ?? { tone: "gray" as const, label: r.status };
                return (
                  <tr key={r.id}>
                    <td className="border-b border-soft px-3 py-3">
                      <span className="block font-semibold">{r.name}</span>
                      <span className="text-xs text-muted">
                        {r.owner} · {r.email}
                      </span>
                    </td>
                    <td className="border-b border-soft px-3 py-3">{getNiche(r.niche).label}</td>
                    <td className="border-b border-soft px-3 py-3">
                      {isPlanId(r.plan) ? getPlan(r.plan).name : r.plan}
                      {r.status === "TRIALING" && isPlanId(r.desiredPlan) && <span className="block text-xs text-muted">quer {getPlan(r.desiredPlan).name}</span>}
                    </td>
                    <td className="border-b border-soft px-3 py-3">
                      <Badge tone={s.tone}>{s.label}</Badge>
                    </td>
                    <td className="border-b border-soft px-3 py-3 text-right">{formatBRL(r.chargeCents)}</td>
                    <td className="border-b border-soft px-3 py-3 text-right">{formatBRL(r.mediaCents)}</td>
                    <td className="border-b border-soft px-3 py-3 text-right">{formatInt(r.clicks)}</td>
                    <td className="border-b border-soft px-3 py-3 text-right">{r.activeCampaigns}</td>
                    <td className={`border-b border-soft px-3 py-3 text-right font-semibold ${r.marginCents < 0 ? "text-danger" : "text-grow-dark"}`}>{formatBRL(r.marginCents)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="text-sm text-muted">Nenhum cliente ainda.</p>}
      </Card>
      <p className="text-xs text-muted">
        <Link href="/" className="text-brand">
          Ver o site
        </Link>
      </p>
    </div>
  );
}
