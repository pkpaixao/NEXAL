import type { AdPlatformId, AdsPlatform, CampaignSpec, ConnectedAccount, InsightsResult } from "./types";

/**
 * Plataforma de anúncios simulada.
 *
 * Gera números determinísticos (o mesmo dia da mesma campanha sempre dá o mesmo
 * resultado) e plausíveis: gasto perto da verba diária, custo por clique dentro da
 * faixa do nicho, mais movimento na sexta e no sábado.
 */
function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Número pseudoaleatório entre 0 e 1 a partir de uma semente. */
export function seeded(seed: string): number {
  return (hash(seed) % 10000) / 10000;
}

export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

const WEEKDAY_WEIGHT = [0.95, 0.8, 0.85, 0.9, 1.0, 1.25, 1.2]; // dom..sáb

export class SimulatedAdsPlatform implements AdsPlatform {
  readonly simulated = true;
  constructor(readonly platform: AdPlatformId) {}

  authorizeUrl(state: string): string {
    return `/painel/conectar/simulado?platform=${this.platform}&state=${encodeURIComponent(state)}`;
  }

  async completeAuthorization(code: string): Promise<ConnectedAccount> {
    const suffix = hash(code).toString().slice(0, 10);
    return {
      externalAccountId: this.platform === "META" ? `act_${suffix}` : `${suffix.slice(0, 3)}-${suffix.slice(3, 6)}-${suffix.slice(6, 10)}`,
      accountName: this.platform === "META" ? "Conta de anúncios (simulada)" : "Google Ads (simulada)",
      tokenRef: null,
    };
  }

  async createCampaign(_account: ConnectedAccount, spec: CampaignSpec) {
    const externalId = `sim_${this.platform.toLowerCase()}_${hash(spec.name + spec.startDate.toISOString() + Math.random())}`;
    return { externalId, status: "ACTIVE" as const };
  }

  async setStatus() {
    // Nada a fazer: o status fica guardado no banco do NEXAL.
  }

  async getInsights(
    _account: ConnectedAccount,
    externalId: string,
    range: { from: Date; to: Date },
    context: { dailyBudgetCents: number; cpcRangeCents: [number, number]; reportingAreas: string[]; objective: "TRAFFIC" | "WHATSAPP" },
  ): Promise<InsightsResult> {
    const daily: InsightsResult["daily"] = [];
    const byArea: InsightsResult["byArea"] = [];
    const [cpcMin, cpcMax] = context.cpcRangeCents;
    const areas = context.reportingAreas.length ? context.reportingAreas : ["Região principal"];
    // Pesos fixos por área: a primeira (mais perto da loja) concentra mais cliques.
    const areaWeights = areas.map((a, i) => (1 / (i + 1.4)) * (0.8 + 0.4 * seeded(externalId + a)));
    const weightSum = areaWeights.reduce((s, w) => s + w, 0);

    for (let d = startOfUtcDay(range.from); d <= range.to; d = new Date(d.getTime() + 86400000)) {
      const key = `${externalId}:${dayKey(d)}`;
      const weekday = WEEKDAY_WEIGHT[d.getUTCDay()];
      // Dia corrente: só a parte do dia que já passou (o painel mostra "hoje até agora").
      const elapsed = Math.min(1, (range.to.getTime() - d.getTime()) / 86400000);
      const spendCents = Math.round(context.dailyBudgetCents * (0.85 + 0.15 * seeded(key + "s")) * Math.min(1.15, weekday) * elapsed);
      const cpc = cpcMin + (cpcMax - cpcMin) * seeded(key + "c") / Math.max(0.8, weekday);
      const clicks = Math.max(0, Math.round(spendCents / Math.max(cpcMin, cpc)));
      const ctr = 0.012 + 0.01 * seeded(key + "t");
      const impressions = Math.round(clicks / ctr);
      const reach = Math.round(impressions / (1.4 + 0.5 * seeded(key + "f")));
      const conversationRate = context.objective === "WHATSAPP" ? 0.18 : 0.06;
      const conversations = Math.round(clicks * conversationRate * (0.7 + 0.6 * seeded(key + "w")));
      daily.push({ date: new Date(d), impressions, reach, clicks, spendCents, conversations });

      let assigned = 0;
      areas.forEach((area, i) => {
        const share = i === areas.length - 1 ? clicks - assigned : Math.round((clicks * areaWeights[i]) / weightSum);
        assigned += share;
        byArea.push({ date: new Date(d), area, clicks: Math.max(0, share) });
      });
    }
    return { daily, byArea };
  }
}
