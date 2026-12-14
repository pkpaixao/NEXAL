import type { AdsPlatform, CampaignSpec, ConnectedAccount, GeoTarget, InsightsResult } from "./types";

/**
 * Implementação real para a Meta Marketing API.
 *
 * AINDA NÃO TESTADA contra a API: depende do app de desenvolvedor do NEXAL com
 * acesso avançado a `ads_management` e `ads_read` (App Review + verificação do negócio).
 * Ligue com ADS_PROVIDER=meta quando o acesso sair e valide cada chamada no
 * ambiente de testes da Meta antes de usar com clientes.
 *
 * Fluxo de criação: Campaign (objetivo) → Ad Set (público, área, verba) → Ad Creative → Ad.
 * Documentação: https://developers.facebook.com/docs/marketing-api
 */
const GRAPH = "https://graph.facebook.com";

type TokenStore = {
  /** Lê o token de acesso a partir da referência guardada no banco. */
  read(tokenRef: string): Promise<string>;
  /** Guarda o token e devolve a referência. */
  save(token: string): Promise<string>;
};

export class MetaGraphAdsPlatform implements AdsPlatform {
  readonly platform = "META" as const;
  readonly simulated = false;

  constructor(
    private readonly config: {
      appId: string;
      appSecret: string;
      redirectUri: string;
      version: string;
      /** Página do Facebook do cliente que assina os anúncios. */
      resolvePageId: (account: ConnectedAccount) => Promise<string>;
    },
    private readonly tokens: TokenStore,
  ) {}

  private url(path: string, params: Record<string, string> = {}) {
    const u = new URL(`${GRAPH}/${this.config.version}/${path}`);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
    return u.toString();
  }

  private async call<T>(method: "GET" | "POST", path: string, token: string, body?: Record<string, unknown>): Promise<T> {
    const params: Record<string, string> = { access_token: token };
    let init: RequestInit = { method };
    if (method === "POST" && body) {
      const form = new URLSearchParams();
      for (const [k, v] of Object.entries(body)) form.set(k, typeof v === "string" ? v : JSON.stringify(v));
      init = { method, body: form };
    } else if (body) {
      for (const [k, v] of Object.entries(body)) params[k] = typeof v === "string" ? v : JSON.stringify(v);
    }
    const res = await fetch(this.url(path, params), init);
    const json = await res.json();
    if (!res.ok || json.error) {
      throw new Error(`Meta API ${path}: ${json.error?.message ?? res.statusText}`);
    }
    return json as T;
  }

  authorizeUrl(state: string): string {
    const u = new URL(`https://www.facebook.com/${this.config.version}/dialog/oauth`);
    u.searchParams.set("client_id", this.config.appId);
    u.searchParams.set("redirect_uri", this.config.redirectUri);
    u.searchParams.set("state", state);
    u.searchParams.set("scope", "ads_management,ads_read,business_management,pages_show_list");
    return u.toString();
  }

  async completeAuthorization(code: string): Promise<ConnectedAccount> {
    const short = await this.call<{ access_token: string }>("GET", "oauth/access_token", "", {
      client_id: this.config.appId,
      client_secret: this.config.appSecret,
      redirect_uri: this.config.redirectUri,
      code,
    });
    const long = await this.call<{ access_token: string }>("GET", "oauth/access_token", "", {
      grant_type: "fb_exchange_token",
      client_id: this.config.appId,
      client_secret: this.config.appSecret,
      fb_exchange_token: short.access_token,
    });
    const accounts = await this.call<{ data: { id: string; name: string }[] }>("GET", "me/adaccounts", long.access_token, {
      fields: "id,name",
    });
    const first = accounts.data[0];
    if (!first) throw new Error("Nenhuma conta de anúncios encontrada neste login.");
    // TODO: deixar o dono escolher a conta quando houver mais de uma.
    return { externalAccountId: first.id, accountName: first.name, tokenRef: await this.tokens.save(long.access_token) };
  }

  private geoTargeting(geo: GeoTarget) {
    switch (geo.kind) {
      case "RADIUS":
        return {
          custom_locations: [{ latitude: geo.latitude, longitude: geo.longitude, radius: geo.radiusKm, distance_unit: "kilometer" }],
        };
      case "PLACES":
        // TODO: resolver bairros/cidade em chaves de localização com GET /search?type=adgeolocation.
        return { countries: ["BR"] };
      case "STATE":
        // TODO: resolver a chave da região (estado) com GET /search?type=adgeolocation&location_types=["region"].
        return { countries: ["BR"] };
      case "COUNTRY":
        return { countries: [geo.countryCode] };
    }
  }

  async createCampaign(account: ConnectedAccount, spec: CampaignSpec) {
    if (!account.tokenRef) throw new Error("Conta sem token de acesso.");
    const token = await this.tokens.read(account.tokenRef);
    const act = account.externalAccountId;

    const campaign = await this.call<{ id: string }>("POST", `${act}/campaigns`, token, {
      name: spec.name,
      objective: spec.objective === "WHATSAPP" ? "OUTCOME_ENGAGEMENT" : "OUTCOME_TRAFFIC",
      status: "PAUSED",
      special_ad_categories: [],
    });

    // TODO: trocar os nomes de interesse por IDs com GET /search?type=adinterest&q=...
    const adset = await this.call<{ id: string }>("POST", `${act}/adsets`, token, {
      name: `${spec.name} · público`,
      campaign_id: campaign.id,
      daily_budget: String(spec.dailyBudgetCents),
      billing_event: "IMPRESSIONS",
      optimization_goal: spec.objective === "WHATSAPP" ? "CONVERSATIONS" : "LINK_CLICKS",
      bid_strategy: "LOWEST_COST_WITHOUT_CAP",
      start_time: spec.startDate.toISOString(),
      ...(spec.endDate ? { end_time: spec.endDate.toISOString() } : {}),
      targeting: {
        geo_locations: this.geoTargeting(spec.geo),
        age_min: spec.ageMin,
        age_max: spec.ageMax,
        publisher_platforms: ["facebook", "instagram"],
      },
      status: "PAUSED",
    });

    const pageId = await this.config.resolvePageId(account);
    const first = spec.creatives[0];
    const creative = await this.call<{ id: string }>("POST", `${act}/adcreatives`, token, {
      name: `${spec.name} · criativo`,
      object_story_spec: {
        page_id: pageId,
        link_data: { link: spec.destinationUrl, message: first.body, name: first.headline },
      },
    });
    await this.call("POST", `${act}/ads`, token, {
      name: `${spec.name} · anúncio`,
      adset_id: adset.id,
      creative: { creative_id: creative.id },
      status: "PAUSED",
    });

    // Liga tudo só no fim, para não veicular algo pela metade.
    await this.call("POST", adset.id, token, { status: "ACTIVE" });
    await this.call("POST", campaign.id, token, { status: "ACTIVE" });
    return { externalId: campaign.id, status: "ACTIVE" as const };
  }

  async setStatus(account: ConnectedAccount, externalId: string, status: "ACTIVE" | "PAUSED") {
    if (!account.tokenRef) throw new Error("Conta sem token de acesso.");
    const token = await this.tokens.read(account.tokenRef);
    await this.call("POST", externalId, token, { status });
  }

  async getInsights(account: ConnectedAccount, externalId: string, range: { from: Date; to: Date }): Promise<InsightsResult> {
    if (!account.tokenRef) throw new Error("Conta sem token de acesso.");
    const token = await this.tokens.read(account.tokenRef);
    const timeRange = { since: range.from.toISOString().slice(0, 10), until: range.to.toISOString().slice(0, 10) };
    type Row = { date_start: string; impressions: string; reach: string; inline_link_clicks?: string; spend: string; actions?: { action_type: string; value: string }[] };
    const res = await this.call<{ data: Row[] }>("GET", `${externalId}/insights`, token, {
      fields: "impressions,reach,inline_link_clicks,spend,actions",
      time_range: timeRange,
      time_increment: "1",
    });
    const daily = res.data.map((r) => ({
      date: new Date(`${r.date_start}T00:00:00Z`),
      impressions: Number(r.impressions),
      reach: Number(r.reach),
      clicks: Number(r.inline_link_clicks ?? 0),
      spendCents: Math.round(Number(r.spend) * 100),
      conversations: Number(r.actions?.find((a) => a.action_type === "onsite_conversion.messaging_conversation_started_7d")?.value ?? 0),
    }));
    // A Meta não quebra por bairro; o mais próximo é breakdowns=region (estado) ou DMA.
    // TODO: decidir a quebra geográfica possível no painel com dados reais.
    return { daily, byArea: [] };
  }
}
