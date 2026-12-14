/**
 * Contrato que o NEXAL usa para falar com qualquer plataforma de anúncios.
 *
 * Hoje roda a implementação simulada (ver simulated.ts). Quando a Meta aprovar o
 * acesso avançado à Marketing API, basta ligar ADS_PROVIDER=meta e a
 * implementação de meta-graph.ts entra no lugar, sem mexer nas telas nem nos serviços.
 */
export type AdPlatformId = "META" | "GOOGLE";

export type ConnectedAccount = {
  externalAccountId: string;
  accountName: string;
  /** Referência ao token guardado fora do banco. */
  tokenRef: string | null;
};

export type GeoTarget =
  | { kind: "RADIUS"; latitude: number; longitude: number; radiusKm: number }
  | { kind: "PLACES"; neighborhoods: string[]; city: string; state: string; includeNearby: boolean }
  | { kind: "STATE"; state: string }
  | { kind: "COUNTRY"; countryCode: "BR" };

export type CampaignSpec = {
  name: string;
  objective: "TRAFFIC" | "WHATSAPP";
  dailyBudgetCents: number;
  startDate: Date;
  endDate?: Date;
  geo: GeoTarget;
  interests: string[];
  ageMin: number;
  ageMax: number;
  destinationUrl: string;
  whatsappNumber?: string;
  creatives: { headline: string; body: string }[];
  /** Usado pela simulação para gerar custo por clique realista do nicho. */
  cpcRangeCents: [number, number];
  /** Bairros/regiões para quebrar o resultado no painel. */
  reportingAreas: string[];
};

export type CreatedCampaign = {
  externalId: string;
  status: "ACTIVE" | "PAUSED" | "REJECTED";
};

export type DailyInsight = {
  date: Date;
  impressions: number;
  reach: number;
  clicks: number;
  spendCents: number;
  conversations: number;
};

export type AreaInsight = {
  date: Date;
  area: string;
  clicks: number;
};

export type InsightsResult = {
  daily: DailyInsight[];
  byArea: AreaInsight[];
};

export interface AdsPlatform {
  readonly platform: AdPlatformId;
  readonly simulated: boolean;
  /** URL do login oficial onde o dono autoriza o NEXAL a operar a conta de anúncios. */
  authorizeUrl(state: string): string;
  /** Troca o código de autorização pela conta conectada. */
  completeAuthorization(code: string): Promise<ConnectedAccount>;
  createCampaign(account: ConnectedAccount, spec: CampaignSpec): Promise<CreatedCampaign>;
  setStatus(account: ConnectedAccount, externalId: string, status: "ACTIVE" | "PAUSED"): Promise<void>;
  getInsights(
    account: ConnectedAccount,
    externalId: string,
    range: { from: Date; to: Date },
    context: { dailyBudgetCents: number; cpcRangeCents: [number, number]; reportingAreas: string[]; objective: "TRAFFIC" | "WHATSAPP" },
  ): Promise<InsightsResult>;
}
