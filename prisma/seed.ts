/**
 * Dados de demonstração: um administrador do NEXAL e três negócios
 * (um no teste grátis e dois pagantes) com 45 dias de métricas simuladas.
 *
 * Rode com: npm run db:seed
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import { getNiche, type NicheId } from "../src/lib/domain/niches";
import { quote } from "../src/lib/domain/pricing";
import { TRIAL, type PlanId } from "../src/lib/domain/plans";
import { SimulatedAdsPlatform, startOfUtcDay } from "../src/lib/integrations/ads/simulated";

const db = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./prisma/dev.db" }) });
const ads = new SimulatedAdsPlatform("META");
const DAY = 86400000;

type Demo = {
  email: string;
  owner: string;
  business: string;
  niche: NicheId;
  neighborhood: string;
  city: string;
  state: string;
  areaType: string;
  radiusKm?: number;
  areas: string;
  plan: PlanId;
  status: "ACTIVE" | "TRIALING";
  daysAgo: number;
};

const demos: Demo[] = [
  { email: "hamburgueria@demo.nexal", owner: "Carla Souza", business: "Hamburgueria do Bairro", niche: "FOOD", neighborhood: "Centro", city: "Campinas", state: "SP", areaType: "RADIUS", radiusKm: 3, areas: "Centro, Vila Nova, Jardim América, Santa Cruz", plan: "PLATINUM", status: "ACTIVE", daysAgo: 45 },
  { email: "clinica@demo.nexal", owner: "Rafael Lima", business: "Clínica Sorriso", niche: "HEALTH", neighborhood: "Cambuí", city: "Campinas", state: "SP", areaType: "CITY_AND_NEARBY", areas: "Campinas, Valinhos, Sumaré, Hortolândia", plan: "GOLD", status: "ACTIVE", daysAgo: 40 },
  { email: "barbearia@demo.nexal", owner: "Diego Alves", business: "Barbearia Navalha", niche: "SERVICES", neighborhood: "Taquaral", city: "Campinas", state: "SP", areaType: "NEARBY_NEIGHBORHOODS", areas: "Taquaral, Castelo, Parque Brasil", plan: "PLATINUM", status: "TRIALING", daysAgo: 3 },
];

async function main() {
  await db.user.deleteMany({ where: { email: { endsWith: "@demo.nexal" } } });
  await db.user.deleteMany({ where: { email: "admin@nexal.local" } });
  const passwordHash = await bcrypt.hash("nexal1234", 10);
  await db.user.create({ data: { email: "admin@nexal.local", name: "Equipe NEXAL", passwordHash, role: "ADMIN" } });

  const now = new Date();
  for (const d of demos) {
    const start = new Date(startOfUtcDay(now).getTime() - d.daysAgo * DAY);
    const trial = d.status === "TRIALING";
    const q = quote(trial ? TRIAL.plan : d.plan, d.niche);
    const user = await db.user.create({
      data: {
        email: d.email,
        name: d.owner,
        passwordHash,
        createdAt: start,
        business: {
          create: {
            name: d.business,
            niche: d.niche,
            address: "Rua de Demonstração, 100",
            neighborhood: d.neighborhood,
            city: d.city,
            state: d.state,
            whatsapp: "(19) 90000-0000",
            areaType: d.areaType,
            radiusKm: d.radiusKm ?? null,
            reportingAreas: d.areas,
            createdAt: start,
            connections: { create: { platform: "META", externalAccountId: `act_demo${d.daysAgo}`, accountName: "Conta de anúncios (simulada)", connectedAt: start } },
            subscription: {
              create: {
                plan: trial ? TRIAL.plan : d.plan,
                desiredPlan: d.plan,
                status: d.status,
                billingModel: q.billingModel,
                monthlyFeeCents: q.monthlyFeeCents,
                mediaBudgetCents: trial ? TRIAL.mediaBudgetCents : q.mediaBudgetCents,
                trialEndsAt: trial ? new Date(start.getTime() + TRIAL.days * DAY) : null,
                currentPeriodEnd: trial ? null : new Date(now.getTime() + 15 * DAY),
                gatewayCustomerId: "sim_cus_demo",
                invoices: trial
                  ? undefined
                  : {
                      create: [
                        { description: "Mensalidade (mês anterior)", amountCents: q.chargeCents, status: "PAID", method: "PIX", dueDate: new Date(now.getTime() - 15 * DAY), paidAt: new Date(now.getTime() - 15 * DAY) },
                      ],
                    },
              },
            },
          },
        },
      },
      include: { business: true },
    });

    const business = user.business!;
    const dailyBudgetCents = trial ? Math.round(TRIAL.mediaBudgetCents / TRIAL.days) : Math.round(q.mediaBudgetCents / 30);
    const campaign = await db.campaign.create({
      data: {
        businessId: business.id,
        platform: "META",
        externalId: `sim_meta_demo_${d.daysAgo}`,
        name: `${d.business} · Tráfego${trial ? " · teste" : ""}`,
        objective: "TRAFFIC",
        status: "ACTIVE",
        dailyBudgetCents,
        targetingJson: JSON.stringify({ interests: getNiche(d.niche).interests }),
        creativesJson: "[]",
        isTrial: trial,
        startedAt: start,
        createdAt: start,
        lastSyncedAt: now,
      },
    });
    const insights = await ads.getInsights(
      { externalAccountId: "", accountName: "", tokenRef: null },
      campaign.externalId!,
      { from: start, to: now },
      { dailyBudgetCents, cpcRangeCents: getNiche(d.niche).cpcRangeCents, reportingAreas: d.areas.split(", "), objective: "TRAFFIC" },
    );
    await db.metricDaily.createMany({ data: insights.daily.map((m) => ({ campaignId: campaign.id, ...m, date: startOfUtcDay(m.date) })) });
    await db.metricArea.createMany({ data: insights.byArea.map((m) => ({ campaignId: campaign.id, ...m, date: startOfUtcDay(m.date) })) });
  }
  console.log("Dados de demonstração criados.");
  console.log("Admin: admin@nexal.local / nexal1234");
  console.log("Clientes: hamburgueria@demo.nexal, clinica@demo.nexal, barbearia@demo.nexal / nexal1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
