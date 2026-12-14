import Link from "next/link";
import { LiveRefresh } from "./live-refresh";
import { StatusBadge } from "./status-badge";
import { Card, SimulatedNotice, cx } from "./ui";
import { formatBRL, formatInt } from "@/lib/domain/money";
import { delta, type DashboardData } from "@/lib/services/metrics";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function DeltaText({ value, invert = false, suffix, dark = false }: { value: number | null; invert?: boolean; suffix: string; dark?: boolean }) {
  if (value === null) return <span className={cx("text-[13px]", dark ? "text-white/70" : "text-muted")}>Sem período anterior para comparar</span>;
  const good = invert ? value <= 0 : value >= 0;
  const arrow = value >= 0 ? "↑" : "↓";
  const color = dark ? (good ? "text-[#6EE7B7]" : "text-white/80") : good ? "text-grow-dark" : "text-warn";
  return (
    <span className={cx("text-[13px] font-semibold", color)}>
      {arrow} {Math.abs(Math.round(value * 100))}% {suffix}
    </span>
  );
}

/**
 * Resultados de um cliente. Usado no painel do cliente e na página do cliente no
 * painel administrativo, para os dois verem exatamente os mesmos números.
 */
export function DashboardView({
  data,
  eyebrow,
  title,
  periodHref,
  simulated,
  campaignsHref,
}: {
  data: DashboardData;
  eyebrow: string;
  title?: string;
  /** Monta o link de cada período (7 ou 30 dias). */
  periodHref: (days: 7 | 30) => string;
  simulated: boolean;
  campaignsHref?: string;
}) {
  const days = data.days;
  const comparison = days === 7 ? "sobre a semana anterior" : "sobre o mês anterior";
  const t = data.totals;
  const maxDay = Math.max(1, ...data.byDay.map((d) => d.clicks));
  const best = data.byDay.reduce((a, b) => (b.clicks > a.clicks ? b : a), data.byDay[0]);
  const maxArea = Math.max(1, ...data.byArea.map((a) => a.clicks));
  const kpis = [
    { label: "Pessoas alcançadas", value: formatInt(t.reach), d: delta(t.reach, data.previous.reach) },
    { label: "Cliques", value: formatInt(t.clicks), d: delta(t.clicks, data.previous.clicks) },
    { label: "Custo por clique", value: t.cpcCents === null ? "—" : formatBRL(t.cpcCents, { decimals: true }), d: t.cpcCents && data.previous.cpcCents ? delta(t.cpcCents, data.previous.cpcCents) : null, invert: true },
    { label: "Conversas no WhatsApp", value: formatInt(t.conversations), d: delta(t.conversations, data.previous.conversations) },
  ];
  const today = data.today;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-muted">{eyebrow}</span>
          <h1 className="font-display text-[28px] font-semibold leading-9">{title ?? `Resumo dos últimos ${days} dias`}</h1>
          <LiveRefresh lastSyncedAt={data.lastSyncedAt?.toISOString() ?? null} />
        </div>
        <div role="group" aria-label="Período" className="flex gap-1 rounded-xl bg-soft p-1">
          {([7, 30] as const).map((d) => (
            <Link
              key={d}
              href={periodHref(d)}
              aria-current={d === days ? "true" : undefined}
              className={cx("min-h-10 rounded-lg px-4 py-2 text-sm font-semibold", d === days ? "bg-white text-ink shadow-sm" : "text-muted")}
            >
              {d} dias
            </Link>
          ))}
        </div>
      </div>

      {simulated && <SimulatedNotice>Dados simulados: o painel está ligado a uma versão de teste do Meta enquanto o acesso à API oficial não é aprovado.</SimulatedNotice>}

      <section aria-label="Hoje até agora" className="flex flex-wrap items-center gap-x-8 gap-y-3 rounded-2xl border border-line bg-white px-6 py-4">
        <span className="font-display text-base font-semibold">Hoje até agora</span>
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

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {kpis.map((k, i) => (
          <div key={k.label} className={cx("flex flex-col gap-2 rounded-2xl p-5", i === 0 ? "bg-night-gradient text-white shadow-glow" : "border border-line bg-white")}>
            <span className={cx("text-[13px] font-semibold", i === 0 ? "text-white/80" : "text-muted")}>{k.label}</span>
            <span className="font-display text-4xl font-bold tracking-tight">{k.value}</span>
            <DeltaText value={k.d} invert={k.invert} suffix={comparison} dark={i === 0} />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-4">
        <Card className="flex min-w-0 flex-[2_1_460px] flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Cliques por dia</h2>
            {best && best.clicks > 0 && (
              <span className="text-[13px] text-muted">
                Melhor dia: {days === 7 ? WEEKDAYS[best.date.getUTCDay()] : best.date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" })}, {best.clicks} cliques
              </span>
            )}
          </div>
          <div className={cx("flex h-52 items-end border-b border-line px-1", days === 7 ? "gap-4" : "gap-1")} role="img" aria-label={`Gráfico de cliques por dia nos últimos ${days} dias`}>
            {data.byDay.map((d, i) => {
              const isToday = i === data.byDay.length - 1;
              return (
                <div key={d.date.toISOString()} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                  {days === 7 && <span className="text-xs font-semibold text-muted">{d.clicks}</span>}
                  <div
                    title={`${d.clicks} cliques${isToday ? " (hoje, até agora)" : ""}`}
                    className={cx(
                      "w-full max-w-14 rounded-t-md rounded-b-sm",
                      d === best ? "bg-[linear-gradient(180deg,#C026D3_0%,#7C3AED_100%)]" : "bg-[#C4B5FD]",
                      isToday && "opacity-70 outline-2 outline-dashed outline-violet/60",
                    )}
                    style={{ height: `${Math.round((d.clicks / maxDay) * 160)}px` }}
                  />
                </div>
              );
            })}
          </div>
          <div className={cx("flex px-1", days === 7 ? "gap-4" : "gap-1")} aria-hidden="true">
            {data.byDay.map((d, i) => (
              <span key={d.date.toISOString()} className="min-w-0 flex-1 text-center text-xs text-muted">
                {i === data.byDay.length - 1 ? "Hoje" : days === 7 ? WEEKDAYS[d.date.getUTCDay()] : i % 5 === 0 ? d.date.getUTCDate() : ""}
              </span>
            ))}
          </div>
        </Card>

        <Card className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <h2 className="font-display text-lg font-semibold">Cliques por bairro</h2>
          {data.byArea.length === 0 && <p className="text-sm text-muted">Ainda sem dados por bairro neste período.</p>}
          {data.byArea.map((a) => (
            <div key={a.area} className="flex flex-col gap-1.5">
              <div className="flex justify-between gap-2 text-sm">
                <span className="font-semibold">{a.area}</span>
                <span className="font-semibold">{formatInt(a.clicks)}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-soft">
                <div className="h-2 rounded-full bg-brand-gradient" style={{ width: `${Math.round((a.clicks / maxArea) * 100)}%` }} />
              </div>
            </div>
          ))}
        </Card>
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Campanhas</h2>
          {campaignsHref && (
            <Link href={campaignsHref} className="text-sm font-semibold text-brand">
              Gerenciar campanhas
            </Link>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="border-b border-line px-3 py-2.5 font-semibold">Campanha</th>
                <th className="border-b border-line px-3 py-2.5 font-semibold">Situação</th>
                <th className="border-b border-line px-3 py-2.5 text-right font-semibold">Investido</th>
                <th className="border-b border-line px-3 py-2.5 text-right font-semibold">Cliques</th>
              </tr>
            </thead>
            <tbody>
              {data.campaigns.map((c) => (
                <tr key={c.id}>
                  <td className="border-b border-soft px-3 py-3.5 font-semibold">{c.name}</td>
                  <td className="border-b border-soft px-3 py-3.5">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="border-b border-soft px-3 py-3.5 text-right">{formatBRL(c.spendCents, { decimals: true })}</td>
                  <td className="border-b border-soft px-3 py-3.5 text-right font-semibold">{formatInt(c.clicks)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
