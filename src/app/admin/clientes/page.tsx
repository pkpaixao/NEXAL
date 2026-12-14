import Link from "next/link";
import type { Metadata } from "next";
import { SubscriptionBadge } from "@/components/admin-status";
import { Card, cx, inputStyles } from "@/components/ui";
import { formatBRL, formatInt } from "@/lib/domain/money";
import { getNiche } from "@/lib/domain/niches";
import { getPlan, isPlanId } from "@/lib/domain/plans";
import { getAdminOverview } from "@/lib/services/admin";

export const metadata: Metadata = { title: "Clientes" };

const FILTERS = [
  { id: "", label: "Todos" },
  { id: "ACTIVE", label: "Pagantes" },
  { id: "TRIALING", label: "Em teste" },
  { id: "CANCELED", label: "Cancelados" },
];

export default async function ClientsPage({ searchParams }: PageProps<"/admin/clientes">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().toLowerCase() : "";
  const status = typeof params.status === "string" ? params.status : "";
  const { rows } = await getAdminOverview();
  const filtered = rows.filter(
    (r) => (!status || r.status === status) && (!q || [r.name, r.owner, r.email, r.city].some((v) => v.toLowerCase().includes(q))),
  );
  const href = (s: string) => `/admin/clientes?${new URLSearchParams({ ...(q ? { q } : {}), ...(s ? { status: s } : {}) })}`;

  return (
    <>
      <h1 className="font-display text-[28px] font-semibold leading-9">Clientes</h1>
      <div className="flex flex-wrap items-center gap-3">
        <form className="flex min-w-0 flex-[1_1_320px] gap-2" action="/admin/clientes">
          {status && <input type="hidden" name="status" value={status} />}
          <label className="sr-only" htmlFor="q">
            Buscar cliente
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="Buscar por negócio, dono, e-mail ou cidade" className={inputStyles} />
        </form>
        <div className="flex flex-wrap gap-1 rounded-xl bg-soft p-1" role="group" aria-label="Filtrar por situação">
          {FILTERS.map((f) => (
            <Link
              key={f.id}
              href={href(f.id)}
              aria-current={f.id === status ? "true" : undefined}
              className={cx("min-h-10 rounded-lg px-4 py-2 text-sm font-semibold", f.id === status ? "bg-white text-ink shadow-sm" : "text-muted")}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </div>

      <Card className="flex flex-col gap-2">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                {["Negócio", "Nicho", "Plano", "Situação", "Mensalidade", "Mídia no mês", "Cliques no mês", "Campanhas no ar", "Margem"].map((h, i) => (
                  <th key={h} className={cx("border-b border-line px-3 py-2.5 font-semibold", i >= 4 && "text-right")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-canvas">
                  <td className="border-b border-soft px-3 py-3">
                    <Link href={`/admin/clientes/${r.id}`} className="block font-semibold text-ink hover:text-brand">
                      {r.name}
                    </Link>
                    <span className="text-xs text-muted">
                      {r.owner} · {r.city}
                    </span>
                  </td>
                  <td className="border-b border-soft px-3 py-3">{getNiche(r.niche).label}</td>
                  <td className="border-b border-soft px-3 py-3">
                    {isPlanId(r.plan) ? getPlan(r.plan).name : r.plan}
                    {r.status === "TRIALING" && isPlanId(r.desiredPlan) && <span className="block text-xs text-muted">quer {getPlan(r.desiredPlan).name}</span>}
                  </td>
                  <td className="border-b border-soft px-3 py-3">
                    <SubscriptionBadge status={r.status} />
                    {r.openInvoices > 0 && <span className="mt-1 block text-xs text-warn">{r.openInvoices} fatura(s) em aberto</span>}
                  </td>
                  <td className="border-b border-soft px-3 py-3 text-right">{formatBRL(r.chargeCents)}</td>
                  <td className="border-b border-soft px-3 py-3 text-right">{formatBRL(r.mediaCents)}</td>
                  <td className="border-b border-soft px-3 py-3 text-right">{formatInt(r.clicks)}</td>
                  <td className="border-b border-soft px-3 py-3 text-right">{r.activeCampaigns}</td>
                  <td className={cx("border-b border-soft px-3 py-3 text-right font-semibold", r.marginCents < 0 ? "text-danger" : "text-grow-dark")}>{formatBRL(r.marginCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && <p className="px-3 py-4 text-sm text-muted">Nenhum cliente encontrado.</p>}
      </Card>
    </>
  );
}
