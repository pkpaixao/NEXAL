"use client";

import { useState } from "react";
import Link from "next/link";
import type { NicheId } from "@/lib/domain/niches";
import type { PlanId } from "@/lib/domain/plans";
import { cx, buttonStyles } from "./ui";

export type PricingRow = {
  plan: PlanId;
  name: string;
  highlights: string[];
  byNiche: Record<NicheId, { fee: string; media: string; clicks: string; charge: string }>;
};

export function PricingTable({
  rows,
  niches,
  mediaPaidBy,
}: {
  rows: PricingRow[];
  niches: { id: NicheId; label: string }[];
  mediaPaidBy: "CLIENT" | "NEXAL";
}) {
  const [niche, setNiche] = useState<NicheId>("FOOD");
  return (
    <div className="flex flex-col gap-8">
      <div role="group" aria-label="Nicho do negócio" className="flex flex-wrap justify-center gap-2">
        {niches.map((n) => (
          <button
            key={n.id}
            type="button"
            aria-pressed={n.id === niche}
            onClick={() => setNiche(n.id)}
            className={cx(
              "min-h-11 rounded-full border px-4 text-sm font-semibold transition",
              n.id === niche ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:bg-canvas",
            )}
          >
            {n.label}
          </button>
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {rows.map((row) => {
          const featured = row.plan === "PLATINUM";
          const p = row.byNiche[niche];
          return (
            <article
              key={row.plan}
              className={cx(
                "relative flex flex-col gap-5 rounded-3xl p-7",
                featured ? "bg-night-gradient text-white shadow-glow" : "border border-line bg-white",
              )}
            >
              {featured && (
                <span className="absolute -top-3 left-7 rounded-full bg-grow px-3 py-1 text-xs font-bold text-white">Mais escolhido</span>
              )}
              <h3 className="font-display text-2xl font-bold">{row.name}</h3>
              <div className="flex flex-col gap-1">
                <span className="font-display text-4xl font-extrabold tracking-tight">
                  {mediaPaidBy === "CLIENT" ? p.fee : p.charge}
                  <span className={cx("text-base font-medium", featured ? "text-white/70" : "text-muted")}>/mês</span>
                </span>
                <span className={cx("text-sm", featured ? "text-white/80" : "text-muted")}>
                  {mediaPaidBy === "CLIENT"
                    ? `+ verba de anúncio a partir de ${p.media}, paga direto ao Meta e Google`
                    : `com ${p.media} de anúncio inclusos`}
                </span>
                <span className={cx("text-sm font-semibold", featured ? "text-[#6EE7B7]" : "text-grow-dark")}>
                  {p.clicks} cliques estimados por mês
                </span>
              </div>
              <ul className="flex flex-col gap-2.5 text-[15px]">
                {row.highlights.map((h) => (
                  <li key={h} className="flex gap-2.5">
                    <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 size-5 shrink-0">
                      <path d="M5 10.5l3.2 3L15 7" fill="none" stroke={featured ? "#6EE7B7" : "#10B981"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {h}
                  </li>
                ))}
              </ul>
              <Link
                href={`/cadastro?plano=${row.plan}&nicho=${niche}`}
                className={cx("mt-auto", featured ? buttonStyles.primary : buttonStyles.ghost)}
              >
                Testar 7 dias grátis
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
