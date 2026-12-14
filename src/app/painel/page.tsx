import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard-view";
import { ButtonLink, Card } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { describeArea } from "@/lib/domain/niches";
import { getAdsPlatform } from "@/lib/integrations/ads";
import { syncBusinessMetrics } from "@/lib/services/campaigns";
import { getDashboard } from "@/lib/services/metrics";

export const metadata: Metadata = { title: "Visão geral" };

export default async function DashboardPage({ searchParams }: PageProps<"/painel">) {
  const { business } = await requireBusiness();
  const params = await searchParams;
  const days = params.dias === "30" ? 30 : 7;
  await syncBusinessMetrics(business.id);
  const data = await getDashboard(business.id, days);
  const metaConnected = business.connections.some((c) => c.platform === "META" && c.status === "CONNECTED");
  const area = describeArea(business.areaType, business.radiusKm, business.neighborhood, business.city);

  if (data.campaigns.length === 0) {
    return (
      <Card className="flex flex-col items-start gap-4">
        <h1 className="font-display text-xl font-semibold">{metaConnected ? "Falta só publicar sua primeira campanha" : "Conecte sua conta do Meta para começar"}</h1>
        <p className="max-w-2xl text-muted">
          {metaConnected
            ? "A NEXAL já preparou o público e os textos para o seu nicho. Revise e publique em um clique."
            : "Com o login oficial do Facebook, a NEXAL cria os anúncios dentro da sua própria conta. Você continua dono de tudo."}
        </p>
        <ButtonLink href={metaConnected ? "/painel/campanhas" : "/painel/conectar"} variant="primary">
          {metaConnected ? "Revisar e publicar campanha" : "Conectar conta do Meta"}
        </ButtonLink>
      </Card>
    );
  }

  return (
    <>
      <DashboardView
        data={data}
        eyebrow={`${business.name} · ${area}`}
        periodHref={(d) => (d === 7 ? "/painel" : "/painel?dias=30")}
        simulated={getAdsPlatform("META").simulated}
        campaignsHref="/painel/campanhas"
      />
      <p className="text-[13px] leading-5 text-muted">
        Os números vêm do Meta Ads e a tela se atualiza sozinha a cada 30 segundos. A NEXAL mede visibilidade; vendas fechadas entram no painel quando o cardápio digital estiver ativo.
      </p>
    </>
  );
}
