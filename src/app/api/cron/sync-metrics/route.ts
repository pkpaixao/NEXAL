import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { syncCampaignMetrics } from "@/lib/services/campaigns";

/**
 * Sincroniza as métricas de todas as campanhas. Chame de hora em hora por um cron
 * com o cabeçalho `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const campaigns = await db.campaign.findMany({ where: { externalId: { not: null }, status: { in: ["ACTIVE", "PAUSED"] } }, select: { id: true } });
  const failures: string[] = [];
  for (const c of campaigns) {
    try {
      await syncCampaignMetrics(c.id);
    } catch {
      failures.push(c.id);
    }
  }
  return NextResponse.json({ synced: campaigns.length - failures.length, failures });
}
