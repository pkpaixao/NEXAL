import type { Metadata } from "next";
import { StatusBadge } from "@/components/status-badge";
import { Button, ButtonLink, Card, PageTitle, SimulatedNotice } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatBRL } from "@/lib/domain/money";
import { describeArea, getNiche } from "@/lib/domain/niches";
import { getPlan } from "@/lib/domain/plans";
import { getAdsPlatform } from "@/lib/integrations/ads";
import { buildCampaignSpec } from "@/lib/services/campaigns";
import { trialDaysLeft } from "@/lib/services/billing";
import { setCampaignStatusAction } from "../actions";
import { LaunchForm } from "./launch-form";

export const metadata: Metadata = { title: "Campanhas" };

export default async function CampaignsPage({ searchParams }: PageProps<"/painel/campanhas">) {
  const { business } = await requireBusiness();
  const params = await searchParams;
  const sub = business.subscription!;
  const plan = getPlan(sub.plan);
  const niche = getNiche(business.niche);
  const trial = sub.status === "TRIALING";
  const campaigns = await db.campaign.findMany({ where: { businessId: business.id }, orderBy: { createdAt: "desc" } });
  const active = campaigns.filter((c) => c.status === "ACTIVE").length;
  const metaConnected = business.connections.some((c) => c.platform === "META" && c.status === "CONNECTED");
  const spec = buildCampaignSpec(business, { plan: plan.id, monthlyMediaCents: sub.mediaBudgetCents, trial });

  let disabledReason: string | undefined;
  if (!metaConnected) disabledReason = "Conecte a conta do Meta para publicar.";
  else if (sub.status === "CANCELED") disabledReason = "Assinatura cancelada.";
  else if (trial && trialDaysLeft(sub.trialEndsAt) === 0) disabledReason = "O teste grátis acabou. Escolha um plano para publicar.";
  else if (active >= plan.maxActiveCampaigns) disabledReason = `O plano ${plan.name} permite ${plan.maxActiveCampaigns} campanha(s) ativa(s) ao mesmo tempo.`;

  return (
    <>
      <PageTitle title="Campanhas" eyebrow={`${active} de ${plan.maxActiveCampaigns} campanha(s) ativa(s) no ${trial ? "teste" : `plano ${plan.name}`}`} />
      {getAdsPlatform("META").simulated && <SimulatedNotice>Modo simulado: a campanha é registrada no NEXAL e gera métricas de teste, sem ir para o Meta de verdade.</SimulatedNotice>}
      {typeof params.erro === "string" && <p className="rounded-xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger">{params.erro}</p>}
      {params.conectado && <p className="rounded-xl bg-grow-50 px-4 py-3 text-sm font-medium text-grow-dark">Conta do Meta conectada. Revise a campanha abaixo e publique.</p>}

      <Card className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-semibold">Nova campanha</h2>
          <p className="text-sm text-muted">Montada automaticamente pelo seu nicho, pela sua área e pela verba {trial ? "do teste" : "do plano"}.</p>
        </div>
        <dl className="grid gap-5 text-sm md:grid-cols-3">
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-semibold text-muted">Público</dt>
            <dd>
              Interesse em {spec.interests.join(", ").toLowerCase()} · {spec.ageMin} a {spec.ageMax} anos
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-semibold text-muted">Onde aparece</dt>
            <dd>{describeArea(business.areaType, business.radiusKm, business.neighborhood, business.city)}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-semibold text-muted">Verba</dt>
            <dd>
              {formatBRL(spec.dailyBudgetCents, { decimals: true })} por dia{" "}
              {trial ? "· paga pela NEXAL durante o teste" : `· cerca de ${formatBRL(sub.mediaBudgetCents)} por mês, no seu cartão do Meta`}
            </dd>
          </div>
        </dl>
        <div className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold text-muted">Variações do anúncio ({niche.label.toLowerCase()})</h3>
          <div className="grid gap-3 md:grid-cols-3">
            {spec.creatives.map((c) => (
              <div key={c.headline} className="flex flex-col gap-1.5 rounded-xl border border-line bg-canvas p-4">
                <span className="font-semibold">{c.headline}</span>
                <span className="text-sm text-muted">{c.body}</span>
              </div>
            ))}
          </div>
        </div>
        {metaConnected ? (
          <LaunchForm allowWhatsapp={plan.channels.includes("WHATSAPP")} disabledReason={disabledReason} />
        ) : (
          <ButtonLink href="/painel/conectar" variant="primary" className="w-fit">
            Conectar conta do Meta
          </ButtonLink>
        )}
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-semibold">Suas campanhas</h2>
        {campaigns.length === 0 ? (
          <p className="text-sm text-muted">Nenhuma campanha ainda.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-soft">
            {campaigns.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div className="flex flex-col gap-1">
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-[13px] text-muted">
                    {c.platform === "META" ? "Instagram e Facebook" : "Google"} · {formatBRL(c.dailyBudgetCents, { decimals: true })}/dia
                    {c.startedAt && ` · desde ${c.startedAt.toLocaleDateString("pt-BR")}`}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={c.status} />
                  {(c.status === "ACTIVE" || c.status === "PAUSED") && !c.isTrial && (
                    <form action={setCampaignStatusAction}>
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
    </>
  );
}
