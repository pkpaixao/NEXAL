import type { Metadata } from "next";
import { Badge, Button, Card, PageTitle, SimulatedNotice } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { getPlan } from "@/lib/domain/plans";
import { getAdsPlatform } from "@/lib/integrations/ads";
import { startMetaConnection } from "../actions";

export const metadata: Metadata = { title: "Contas de anúncio" };

export default async function ConnectPage({ searchParams }: PageProps<"/painel/conectar">) {
  const { business } = await requireBusiness();
  const params = await searchParams;
  const meta = business.connections.find((c) => c.platform === "META" && c.status === "CONNECTED");
  const plan = getPlan(business.subscription!.desiredPlan);
  const simulated = getAdsPlatform("META").simulated;

  return (
    <>
      <PageTitle eyebrow={params.novo ? "Conta criada. Próximo passo:" : undefined} title="Contas de anúncio" />
      {simulated && (
        <SimulatedNotice>
          Modo simulado: o botão abre uma tela de autorização de teste no lugar do login do Facebook. Quando a Meta aprovar o app do NEXAL, ele passa a usar o login oficial.
        </SimulatedNotice>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Meta (Instagram e Facebook)</h2>
            {meta ? <Badge tone="green">Conectada</Badge> : <Badge tone="amber">Não conectada</Badge>}
          </div>
          {meta ? (
            <p className="text-sm text-muted">
              {meta.accountName} · {meta.externalAccountId}
              <br />
              Conectada em {meta.connectedAt.toLocaleDateString("pt-BR")}
            </p>
          ) : (
            <p className="text-sm leading-6 text-muted">
              Você entra com o seu Facebook e autoriza a NEXAL a criar anúncios na sua conta. A verba sai do seu cartão cadastrado lá, e você pode tirar o acesso quando quiser.
            </p>
          )}
          <form action={startMetaConnection}>
            <Button type="submit" variant={meta ? "ghost" : "primary"}>
              {meta ? "Reconectar" : "Entrar com Facebook"}
            </Button>
          </form>
        </Card>
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold">Google Ads (Pesquisa e Maps)</h2>
            <Badge tone="gray">Em breve</Badge>
          </div>
          <p className="text-sm leading-6 text-muted">
            {plan.channels.includes("GOOGLE")
              ? "Seu plano inclui Google. A conexão chega na próxima fase do produto."
              : "Disponível a partir do Platinum, na próxima fase do produto."}
          </p>
        </Card>
      </div>
    </>
  );
}
