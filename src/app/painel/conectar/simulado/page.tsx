import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { Button, ButtonLink, Card } from "@/components/ui";
import { requireBusiness } from "@/lib/auth";
import { getAdsPlatform } from "@/lib/integrations/ads";
import { approveSimulatedConnection } from "../../actions";

export const metadata: Metadata = { title: "Autorizar conta de anúncios (simulado)" };

/** Faz o papel da tela de consentimento do Facebook enquanto a integração é simulada. */
export default async function SimulatedConsentPage({ searchParams }: PageProps<"/painel/conectar/simulado">) {
  const { business } = await requireBusiness();
  if (!getAdsPlatform("META").simulated) redirect("/painel/conectar");
  const params = await searchParams;
  const state = typeof params.state === "string" ? params.state : "";

  return (
    <Card className="mx-auto flex w-full max-w-lg flex-col gap-5">
      <Logo size={28} />
      <h1 className="font-display text-2xl font-bold">Autorizar a NEXAL na sua conta de anúncios</h1>
      <p className="text-sm leading-6 text-muted">
        Esta é uma tela de teste. No produto final, aqui aparece o login oficial do Facebook pedindo as permissões
        <strong> ads_management</strong> e <strong>ads_read</strong> para a conta de anúncios de {business.name}.
      </p>
      <form action={approveSimulatedConnection} className="flex flex-wrap gap-3">
        <input type="hidden" name="state" value={state} />
        <input type="hidden" name="code" value={`sim-${business.id}`} />
        <Button type="submit" variant="primary">
          Autorizar
        </Button>
        <ButtonLink href="/painel/conectar" variant="ghost">
          Cancelar
        </ButtonLink>
      </form>
    </Card>
  );
}
