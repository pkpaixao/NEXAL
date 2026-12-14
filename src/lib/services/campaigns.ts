import "server-only";
import { db } from "../db";
import { getNiche, type NicheId } from "../domain/niches";
import { getPlan, TRIAL, type PlanId } from "../domain/plans";
import { getAdsPlatform } from "../integrations/ads";
import { startOfUtcDay } from "../integrations/ads/simulated";
import type { CampaignSpec, ConnectedAccount, GeoTarget } from "../integrations/ads/types";

type BusinessForCampaign = {
  id: string;
  name: string;
  niche: string;
  neighborhood: string;
  city: string;
  state: string;
  latitude: number | null;
  longitude: number | null;
  whatsapp: string;
  instagram: string | null;
  areaType: string;
  radiusKm: number | null;
  reportingAreas: string;
};

export function reportingAreasOf(business: Pick<BusinessForCampaign, "reportingAreas" | "neighborhood">): string[] {
  const list = business.reportingAreas
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length ? list : [business.neighborhood, "Bairros vizinhos"];
}

function geoTarget(b: BusinessForCampaign): GeoTarget {
  switch (b.areaType) {
    case "RADIUS":
    case "REGION":
      // TODO: geocodificar o endereço no cadastro (Google Geocoding) para ter lat/lng reais.
      return { kind: "RADIUS", latitude: b.latitude ?? 0, longitude: b.longitude ?? 0, radiusKm: b.radiusKm ?? 3 };
    case "STATE":
      return { kind: "STATE", state: b.state };
    case "COUNTRY":
      return { kind: "COUNTRY", countryCode: "BR" };
    default:
      return {
        kind: "PLACES",
        neighborhoods: b.areaType === "CITY" || b.areaType === "CITY_AND_NEARBY" ? [] : [b.neighborhood],
        city: b.city,
        state: b.state,
        includeNearby: b.areaType === "NEARBY_NEIGHBORHOODS" || b.areaType === "CITY_AND_NEARBY",
      };
  }
}

function fillTemplate(text: string, b: BusinessForCampaign) {
  return text.replaceAll("{nome}", b.name).replaceAll("{bairro}", b.neighborhood);
}

/** Monta a campanha a partir do nicho, da área do negócio e da verba do plano. */
export function buildCampaignSpec(
  b: BusinessForCampaign,
  opts: { plan: PlanId; monthlyMediaCents: number; trial?: boolean; objective?: "TRAFFIC" | "WHATSAPP"; now?: Date },
): CampaignSpec {
  const niche = getNiche(b.niche as NicheId);
  const now = opts.now ?? new Date();
  const dailyBudgetCents = opts.trial
    ? Math.round(TRIAL.mediaBudgetCents / TRIAL.days)
    : Math.round(opts.monthlyMediaCents / 30);
  const objective = opts.objective ?? "TRAFFIC";
  const whatsappLink = `https://wa.me/55${b.whatsapp.replace(/\D/g, "")}`;
  return {
    name: `${b.name} · ${objective === "WHATSAPP" ? "WhatsApp" : "Tráfego"}${opts.trial ? " · teste" : ""}`,
    objective,
    dailyBudgetCents,
    startDate: now,
    endDate: opts.trial ? new Date(now.getTime() + TRIAL.days * 86400000) : undefined,
    geo: geoTarget(b),
    interests: niche.interests,
    ageMin: niche.ageMin,
    ageMax: niche.ageMax,
    destinationUrl: b.instagram ? `https://instagram.com/${b.instagram.replace(/^@/, "")}` : whatsappLink,
    whatsappNumber: b.whatsapp,
    creatives: niche.adTemplates.map((t) => ({ headline: fillTemplate(t.headline, b), body: fillTemplate(t.body, b) })),
    cpcRangeCents: niche.cpcRangeCents,
    reportingAreas: reportingAreasOf(b),
  };
}

export class CampaignError extends Error {}

async function connectedAccount(businessId: string, platform: "META" | "GOOGLE"): Promise<ConnectedAccount> {
  const conn = await db.adAccountConnection.findUnique({ where: { businessId_platform: { businessId, platform } } });
  if (!conn || conn.status !== "CONNECTED") {
    throw new CampaignError(platform === "META" ? "Conecte a conta de anúncios do Meta antes de criar a campanha." : "Conecte o Google Ads antes.");
  }
  return { externalAccountId: conn.externalAccountId, accountName: conn.accountName, tokenRef: conn.tokenRef };
}

/** Cria e publica uma campanha no Meta para o negócio, respeitando o limite do plano. */
export async function launchMetaCampaign(businessId: string, opts: { objective?: "TRAFFIC" | "WHATSAPP" } = {}) {
  const business = await db.business.findUniqueOrThrow({ where: { id: businessId }, include: { subscription: true } });
  const sub = business.subscription;
  if (!sub || sub.status === "CANCELED") throw new CampaignError("Assinatura inativa.");
  const plan = getPlan(sub.plan);
  const trial = sub.status === "TRIALING";

  if (opts.objective === "WHATSAPP" && !plan.channels.includes("WHATSAPP")) {
    throw new CampaignError("Anúncio de clique para WhatsApp é do plano Diamond.");
  }
  const active = await db.campaign.count({ where: { businessId, status: "ACTIVE" } });
  if (active >= plan.maxActiveCampaigns) {
    throw new CampaignError(`O plano ${plan.name} permite ${plan.maxActiveCampaigns} campanha(s) ativa(s). Pause uma ou mude de plano.`);
  }

  const account = await connectedAccount(businessId, "META");
  const spec = buildCampaignSpec(business, { plan: plan.id, monthlyMediaCents: sub.mediaBudgetCents, trial, objective: opts.objective });
  const ads = getAdsPlatform("META");
  const created = await ads.createCampaign(account, spec);

  return db.campaign.create({
    data: {
      businessId,
      platform: "META",
      externalId: created.externalId,
      name: spec.name,
      objective: spec.objective,
      status: created.status,
      dailyBudgetCents: spec.dailyBudgetCents,
      targetingJson: JSON.stringify({ geo: spec.geo, interests: spec.interests, ageMin: spec.ageMin, ageMax: spec.ageMax, reportingAreas: spec.reportingAreas }),
      creativesJson: JSON.stringify(spec.creatives),
      isTrial: trial,
      startedAt: spec.startDate,
    },
  });
}

export async function setCampaignStatus(businessId: string, campaignId: string, status: "ACTIVE" | "PAUSED") {
  const campaign = await db.campaign.findFirst({ where: { id: campaignId, businessId } });
  if (!campaign || !campaign.externalId) throw new CampaignError("Campanha não encontrada.");
  if (status === "ACTIVE" && campaign.status !== "ACTIVE") {
    const business = await db.business.findUniqueOrThrow({ where: { id: businessId }, include: { subscription: true } });
    const plan = getPlan(business.subscription?.plan ?? "GOLD");
    const active = await db.campaign.count({ where: { businessId, status: "ACTIVE" } });
    if (active >= plan.maxActiveCampaigns) {
      throw new CampaignError(`O plano ${plan.name} permite ${plan.maxActiveCampaigns} campanha(s) ativa(s).`);
    }
  }
  const account = await connectedAccount(businessId, campaign.platform as "META" | "GOOGLE");
  await getAdsPlatform(campaign.platform as "META" | "GOOGLE").setStatus(account, campaign.externalId, status);
  return db.campaign.update({ where: { id: campaign.id }, data: { status } });
}

/** Intervalo mínimo entre leituras na plataforma (a Meta atualiza os números a cada ~15 min). */
export const SYNC_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Busca as métricas na plataforma e grava por dia. Roda sob demanda quando o painel
 * abre (se a última leitura tiver mais de 5 minutos) e pelo endpoint de cron.
 */
export async function syncCampaignMetrics(campaignId: string, opts: { force?: boolean; now?: Date } = {}) {
  const now = opts.now ?? new Date();
  const campaign = await db.campaign.findUniqueOrThrow({ where: { id: campaignId }, include: { business: true } });
  if (!campaign.externalId || !campaign.startedAt) return;
  if (!opts.force && campaign.lastSyncedAt && now.getTime() - campaign.lastSyncedAt.getTime() < SYNC_INTERVAL_MS) return;

  const account = await connectedAccount(campaign.businessId, campaign.platform as "META" | "GOOGLE");
  // Relê os últimos 3 dias (as plataformas ajustam números recentes) ou desde o início.
  const from = campaign.lastSyncedAt
    ? new Date(Math.max(campaign.startedAt.getTime(), startOfUtcDay(now).getTime() - 2 * 86400000))
    : campaign.startedAt;
  const until = campaign.status === "ACTIVE" ? now : (campaign.lastSyncedAt ?? now);
  const niche = getNiche(campaign.business.niche as NicheId);
  const insights = await getAdsPlatform(campaign.platform as "META" | "GOOGLE").getInsights(
    account,
    campaign.externalId,
    { from, to: until },
    {
      dailyBudgetCents: campaign.dailyBudgetCents,
      cpcRangeCents: niche.cpcRangeCents,
      reportingAreas: reportingAreasOf(campaign.business),
      objective: campaign.objective as "TRAFFIC" | "WHATSAPP",
    },
  );

  await db.$transaction([
    ...insights.daily.map((d) =>
      db.metricDaily.upsert({
        where: { campaignId_date: { campaignId, date: startOfUtcDay(d.date) } },
        create: { campaignId, date: startOfUtcDay(d.date), impressions: d.impressions, reach: d.reach, clicks: d.clicks, spendCents: d.spendCents, conversations: d.conversations },
        update: { impressions: d.impressions, reach: d.reach, clicks: d.clicks, spendCents: d.spendCents, conversations: d.conversations },
      }),
    ),
    ...insights.byArea.map((a) =>
      db.metricArea.upsert({
        where: { campaignId_date_area: { campaignId, date: startOfUtcDay(a.date), area: a.area } },
        create: { campaignId, date: startOfUtcDay(a.date), area: a.area, clicks: a.clicks },
        update: { clicks: a.clicks },
      }),
    ),
    db.campaign.update({ where: { id: campaignId }, data: { lastSyncedAt: now } }),
  ]);
}

export async function syncBusinessMetrics(businessId: string) {
  const campaigns = await db.campaign.findMany({ where: { businessId, externalId: { not: null } }, select: { id: true } });
  for (const c of campaigns) await syncCampaignMetrics(c.id);
}

/** Encerra campanhas de teste vencidas. */
export async function endExpiredTrialCampaigns(businessId: string) {
  await db.campaign.updateMany({ where: { businessId, isTrial: true, status: "ACTIVE" }, data: { status: "ENDED" } });
}
