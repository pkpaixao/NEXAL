import Link from "next/link";
import { Logo } from "@/components/logo";
import { PricingTable, type PricingRow } from "@/components/pricing-table";
import { ButtonLink } from "@/components/ui";
import { formatBRL, formatInt } from "@/lib/domain/money";
import { NICHE_LIST, type NicheId } from "@/lib/domain/niches";
import { PLAN_LIST } from "@/lib/domain/plans";
import { currentBillingModel, quote } from "@/lib/domain/pricing";

const steps = [
  { title: "Cadastre seu negócio", text: "Nome, nicho, endereço e WhatsApp. Leva 3 minutos." },
  { title: "Conecte sua conta do Meta", text: "Login oficial do Facebook. Você continua dono da conta e do cartão." },
  { title: "A NEXAL monta a campanha", text: "Público por interesse do seu nicho, na área onde você atende, com textos prontos." },
  { title: "Acompanhe no painel", text: "Alcance, cliques, custo por clique e bairros que mais respondem." },
];

export default function Home() {
  const model = currentBillingModel();
  const rows: PricingRow[] = PLAN_LIST.map((plan) => ({
    plan: plan.id,
    name: plan.name,
    highlights: plan.highlights,
    byNiche: Object.fromEntries(
      NICHE_LIST.map((n) => {
        const q = quote(plan.id, n.id, model);
        return [
          n.id,
          {
            fee: formatBRL(q.monthlyFeeCents),
            media: formatBRL(q.mediaBudgetCents),
            charge: formatBRL(q.chargeCents),
            clicks: `${formatInt(q.estimatedClicks[0])} a ${formatInt(q.estimatedClicks[1])}`,
          },
        ];
      }),
    ) as PricingRow["byNiche"],
  }));

  return (
    <div className="flex flex-col">
      <section className="bg-night-gradient text-white">
        <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-6">
          <Logo light />
          <nav className="flex items-center gap-2">
            <Link href="/entrar" className="rounded-lg px-4 py-2.5 text-sm font-semibold text-white/90 hover:text-white">
              Entrar
            </Link>
            <ButtonLink href="/cadastro" variant="primary">
              Teste grátis
            </ButtonLink>
          </nav>
        </header>
        <div className="mx-auto grid max-w-6xl gap-12 px-6 pb-24 pt-12 md:grid-cols-[1.2fr_1fr] md:items-center">
          <div className="flex flex-col gap-6">
            <span className="w-fit rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[13px] font-semibold text-white/90">
              Anúncios para negócios locais
            </span>
            <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight md:text-[56px]">
              Seu negócio no radar de quem está perto e já quer o que você vende.
            </h1>
            <p className="max-w-xl text-lg leading-7 text-white/80">
              A NEXAL cria e cuida das suas campanhas no Instagram, Facebook e Google. Você acompanha alcance, cliques e
              conversas num painel simples, sem precisar de agência.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/cadastro" variant="primary" className="px-7">
                Começar teste de 7 dias
              </ButtonLink>
              <ButtonLink href="#planos" variant="ghost" className="border-white/25 bg-white/10 text-white hover:bg-white/20">
                Ver planos
              </ButtonLink>
            </div>
            <p className="text-sm text-white/60">No teste, a verba do anúncio é por nossa conta.</p>
          </div>
          <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur">
            <p className="text-[13px] font-semibold text-white/70">Exemplo: hamburgueria, raio de 3 km, 7 dias</p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                ["Pessoas alcançadas", "4.820"],
                ["Cliques", "312"],
                ["Custo por clique", "R$ 0,48"],
                ["Conversas", "38"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl bg-white/10 p-4">
                  <span className="text-xs text-white/70">{label}</span>
                  <p className="font-display text-2xl font-bold">{value}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-white/60">Números ilustrativos. O teste grátis mostra os do seu negócio.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-20">
        <h2 className="font-display text-3xl font-bold">Como funciona</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-6">
              <span className="flex size-9 items-center justify-center rounded-full bg-brand-gradient font-display font-bold text-white">
                {i + 1}
              </span>
              <h3 className="font-display text-lg font-semibold">{s.title}</h3>
              <p className="text-[15px] leading-6 text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="planos" className="mx-auto w-full max-w-6xl scroll-mt-8 px-6 pb-24">
        <div className="mb-10 flex flex-col items-center gap-3 text-center">
          <h2 className="font-display text-3xl font-bold">Planos por nicho</h2>
          <p className="max-w-2xl text-muted">
            {model === "MONTHLY_PLUS_MEDIA"
              ? "Você paga a mensalidade da NEXAL e a verba de anúncio vai direto para o Meta e o Google, no seu cartão. Escolha seu nicho para ver o preço."
              : "Um preço só, com a verba de anúncio inclusa. Escolha seu nicho para ver o preço."}
          </p>
        </div>
        <PricingTable rows={rows} niches={NICHE_LIST.map((n) => ({ id: n.id as NicheId, label: n.label }))} mediaPaidBy={model === "MONTHLY_PLUS_MEDIA" ? "CLIENT" : "NEXAL"} />
        <p className="mt-8 text-center text-sm text-muted">
          A NEXAL mede visibilidade: alcance, cliques e conversas. Só falamos com quem clicou no seu anúncio, nunca com listas compradas.
        </p>
      </section>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted">
          <Logo size={24} />
          <span>NEXAL · Núcleo de Expansão e Aquisição de Leads</span>
        </div>
      </footer>
    </div>
  );
}
