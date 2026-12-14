import { describe, expect, it } from "vitest";
import { SimulatedAdsPlatform } from "@/lib/integrations/ads/simulated";
import { buildCampaignSpec } from "@/lib/services/campaigns";

const account = { externalAccountId: "act_1", accountName: "x", tokenRef: null };
const context = { dailyBudgetCents: 2000, cpcRangeCents: [40, 75] as [number, number], reportingAreas: ["Centro", "Vila Nova"], objective: "TRAFFIC" as const };
const range = { from: new Date("2026-12-01T00:00:00Z"), to: new Date("2026-12-07T12:00:00Z") };

describe("Meta simulado", () => {
  const ads = new SimulatedAdsPlatform("META");

  it("gera um dia de métricas por dia do período, sempre igual para a mesma campanha", async () => {
    const a = await ads.getInsights(account, "sim_1", range, context);
    const b = await ads.getInsights(account, "sim_1", range, context);
    expect(a.daily).toHaveLength(7);
    expect(a).toEqual(b);
  });

  it("mantém custo por clique dentro da faixa do nicho e gasto perto da verba", async () => {
    const { daily } = await ads.getInsights(account, "sim_2", range, context);
    for (const d of daily) {
      const cpc = d.spendCents / d.clicks;
      expect(cpc).toBeGreaterThanOrEqual(40 * 0.95);
      expect(cpc).toBeLessThanOrEqual(75 * 1.05);
      expect(d.spendCents).toBeLessThanOrEqual(2000 * 1.15);
      expect(d.reach).toBeLessThanOrEqual(d.impressions);
    }
  });

  it("no dia corrente mostra só a parte do dia que já passou", async () => {
    const full = await ads.getInsights(account, "sim_4", { from: new Date("2026-12-07T00:00:00Z"), to: new Date("2026-12-08T00:00:00Z") }, context);
    const half = await ads.getInsights(account, "sim_4", { from: new Date("2026-12-07T00:00:00Z"), to: new Date("2026-12-07T12:00:00Z") }, context);
    expect(half.daily[0].spendCents).toBeCloseTo(full.daily[0].spendCents / 2, -1);
    expect(half.daily[0].clicks).toBeLessThan(full.daily[0].clicks);
  });

  it("a quebra por bairro soma o total de cliques do dia", async () => {
    const { daily, byArea } = await ads.getInsights(account, "sim_3", range, context);
    for (const d of daily) {
      const sum = byArea.filter((a) => a.date.getTime() === d.date.getTime()).reduce((s, a) => s + a.clicks, 0);
      expect(sum).toBe(d.clicks);
    }
  });
});

describe("montagem da campanha", () => {
  const business = {
    id: "b1",
    name: "Hamburgueria do Bairro",
    niche: "FOOD",
    neighborhood: "Centro",
    city: "Campinas",
    state: "SP",
    latitude: -22.9,
    longitude: -47.06,
    whatsapp: "(19) 90000-0000",
    instagram: "@hamburgueria",
    areaType: "RADIUS",
    radiusKm: 3,
    reportingAreas: "Centro, Vila Nova",
  };

  it("usa raio, interesses do nicho e verba diária do plano", () => {
    const spec = buildCampaignSpec(business, { plan: "PLATINUM", monthlyMediaCents: 60000, now: new Date("2026-12-01T00:00:00Z") });
    expect(spec.geo).toEqual({ kind: "RADIUS", latitude: -22.9, longitude: -47.06, radiusKm: 3 });
    expect(spec.interests).toContain("Hambúrguer");
    expect(spec.dailyBudgetCents).toBe(2000);
    expect(spec.creatives[0].headline).toContain("Hamburgueria do Bairro");
    expect(spec.reportingAreas).toEqual(["Centro", "Vila Nova"]);
  });

  it("no teste usa R$ 10 por dia por 7 dias", () => {
    const spec = buildCampaignSpec(business, { plan: "GOLD", monthlyMediaCents: 7000, trial: true, now: new Date("2026-12-01T00:00:00Z") });
    expect(spec.dailyBudgetCents).toBe(1000);
    expect(spec.endDate?.toISOString()).toBe("2026-12-08T00:00:00.000Z");
  });

  it("serviços usam bairros, não raio", () => {
    const spec = buildCampaignSpec({ ...business, niche: "SERVICES", areaType: "NEARBY_NEIGHBORHOODS", radiusKm: null }, { plan: "GOLD", monthlyMediaCents: 30000 });
    expect(spec.geo.kind).toBe("PLACES");
  });
});
