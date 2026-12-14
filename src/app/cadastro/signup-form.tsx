"use client";

import { useActionState, useState } from "react";
import { signupAction, type FormState } from "../actions-auth";
import { Button, Field, cx, inputStyles } from "@/components/ui";

export type NicheOption = {
  id: string;
  label: string;
  areaHelp: string;
  areas: { key: string; type: string; label: string; radiusKm?: number }[];
  defaultAreaKey: string;
};

export type PlanOption = {
  id: string;
  name: string;
  byNiche: Record<string, { fee: string; media: string; charge: string }>;
};

const pill = (on: boolean) =>
  cx(
    "min-h-11 rounded-full border px-4 text-sm font-semibold transition cursor-pointer",
    on ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:bg-canvas",
  );

export function SignupForm({
  niches,
  plans,
  initialPlan,
  initialNiche,
  mediaPaidBy,
  trialMedia,
}: {
  niches: NicheOption[];
  plans: PlanOption[];
  initialPlan: string;
  initialNiche: string;
  mediaPaidBy: "CLIENT" | "NEXAL";
  trialMedia: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(signupAction, undefined);
  const v = state?.values ?? {};
  const fe = state?.fieldErrors ?? {};
  const [nicheId, setNicheId] = useState(v.niche ?? initialNiche);
  const niche = niches.find((n) => n.id === nicheId) ?? niches[0];
  const [areaKey, setAreaKey] = useState(niche.defaultAreaKey);
  const area = niche.areas.find((a) => a.key === areaKey) ?? niche.areas.find((a) => a.key === niche.defaultAreaKey)!;
  const [planId, setPlanId] = useState(v.plan ?? initialPlan);
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const price = plan.byNiche[niche.id];

  return (
    <form action={action} className="flex flex-wrap items-start gap-8">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-7 rounded-2xl border border-line bg-white p-6 md:p-10">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[32px] font-bold leading-10 tracking-tight">Coloque seu negócio no radar</h1>
          <p className="text-base leading-6 text-muted">Preencha os dados e a gente monta sua primeira campanha. Ela entra no ar em até 48 horas.</p>
        </div>

        {state?.error && <p className="rounded-xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger">{state.error}</p>}

        <fieldset className="grid gap-5 md:grid-cols-2">
          <legend className="mb-4 font-display text-lg font-semibold">Seus dados</legend>
          <Field label="Seu nome" error={fe.ownerName}>
            <input name="ownerName" defaultValue={v.ownerName} autoComplete="name" className={inputStyles} required />
          </Field>
          <Field label="E-mail" error={fe.email}>
            <input name="email" type="email" defaultValue={v.email} autoComplete="email" className={inputStyles} required />
          </Field>
          <Field label="Senha" error={fe.password} hint="Mínimo de 8 caracteres.">
            <input name="password" type="password" autoComplete="new-password" minLength={8} className={inputStyles} required />
          </Field>
        </fieldset>

        <fieldset className="grid gap-5 md:grid-cols-2">
          <legend className="mb-4 font-display text-lg font-semibold">Seu negócio</legend>
          <Field label="Nome do negócio" error={fe.businessName}>
            <input name="businessName" defaultValue={v.businessName} className={inputStyles} required />
          </Field>
          <Field label="WhatsApp do negócio" error={fe.whatsapp}>
            <input name="whatsapp" type="tel" defaultValue={v.whatsapp} placeholder="(11) 90000-0000" className={inputStyles} required />
          </Field>
          <Field label="Endereço" error={fe.address}>
            <input name="address" defaultValue={v.address} placeholder="Rua das Palmeiras, 120" autoComplete="street-address" className={inputStyles} required />
          </Field>
          <Field label="Bairro" error={fe.neighborhood}>
            <input name="neighborhood" defaultValue={v.neighborhood} className={inputStyles} required />
          </Field>
          <Field label="Cidade" error={fe.city}>
            <input name="city" defaultValue={v.city} autoComplete="address-level2" className={inputStyles} required />
          </Field>
          <Field label="Estado (sigla)" error={fe.state}>
            <input name="state" defaultValue={v.state} maxLength={2} placeholder="SP" autoComplete="address-level1" className={cx(inputStyles, "uppercase")} required />
          </Field>
          <Field label="Instagram (opcional)" error={fe.instagram}>
            <input name="instagram" defaultValue={v.instagram} placeholder="@seunegocio" className={inputStyles} />
          </Field>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 font-display text-lg font-semibold">Nicho do negócio</legend>
          <input type="hidden" name="niche" value={niche.id} />
          <div className="flex flex-wrap gap-2">
            {niches.map((n) => (
              <button
                key={n.id}
                type="button"
                aria-pressed={n.id === niche.id}
                className={pill(n.id === niche.id)}
                onClick={() => {
                  setNicheId(n.id);
                  setAreaKey(n.defaultAreaKey);
                }}
              >
                {n.label}
              </button>
            ))}
          </div>
          {fe.niche && <span className="text-xs font-medium text-danger">{fe.niche}</span>}
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 font-display text-lg font-semibold">Onde seus anúncios aparecem</legend>
          <p className="text-sm leading-5 text-muted">{niche.areaHelp}</p>
          <input type="hidden" name="areaType" value={area.type} />
          {area.radiusKm != null && <input type="hidden" name="radiusKm" value={area.radiusKm} />}
          <div className="flex flex-wrap gap-2">
            {niche.areas.map((a) => (
              <button key={a.key} type="button" aria-pressed={a.key === area.key} className={pill(a.key === area.key)} onClick={() => setAreaKey(a.key)}>
                {a.label}
              </button>
            ))}
          </div>
          {fe.areaType && <span className="text-xs font-medium text-danger">{fe.areaType}</span>}
          <Field label="Bairros ou regiões que você quer acompanhar (opcional)" hint="Separe por vírgula. Eles aparecem no painel, em Cliques por bairro.">
            <input name="reportingAreas" defaultValue={v.reportingAreas} placeholder="Centro, Vila Nova, Jardim América" className={inputStyles} />
          </Field>
        </fieldset>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 font-display text-lg font-semibold">Plano que você quer depois do teste</legend>
          <input type="hidden" name="plan" value={plan.id} />
          <div className="grid gap-2 sm:grid-cols-3">
            {plans.map((p) => {
              const on = p.id === plan.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setPlanId(p.id)}
                  className={cx(
                    "flex cursor-pointer flex-col gap-1 rounded-xl p-3.5 text-left",
                    on ? "border-2 border-violet bg-brand-50" : "border border-line bg-white hover:bg-canvas",
                  )}
                >
                  <span className="text-[15px] font-bold">{p.name}</span>
                  <span className="text-[13px] text-muted">{mediaPaidBy === "CLIENT" ? p.byNiche[niche.id].fee : p.byNiche[niche.id].charge}/mês</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="flex items-start gap-2.5 text-sm leading-5 text-muted">
          <input type="checkbox" name="consent" className="mt-0.5 size-[18px] accent-brand" required defaultChecked={v.consent === "on"} />
          Autorizo a NEXAL a criar anúncios em meu nome no Meta e no Google e li a política de privacidade.
        </label>
        {fe.consent && <span className="-mt-5 text-xs font-medium text-danger">{fe.consent}</span>}
      </div>

      <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 md:sticky md:top-6">
        <div className="relative flex flex-col gap-5 overflow-hidden rounded-[20px] bg-night-gradient p-7 text-white shadow-glow">
          <span className="text-[13px] font-semibold text-white/70">Resumo do seu teste</span>
          <div className="flex flex-col gap-1">
            <span className="font-display text-[28px] font-bold">Plano {plan.name}</span>
            <span className="text-[15px] text-white/80">
              {niche.label} · {area.type === "RADIUS" ? `raio de ${area.label}` : area.label}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/15 bg-white/10 p-3.5">
              <span className="text-xs text-white/70">No teste (7 dias)</span>
              <p className="font-display text-[22px] font-semibold">R$ 0</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-3.5">
              <span className="text-xs text-white/70">Mensalidade depois</span>
              <p className="font-display text-[22px] font-semibold">{mediaPaidBy === "CLIENT" ? price.fee : price.charge}</p>
            </div>
          </div>
          <p className="text-[13px] leading-5 text-white/70">
            O teste roda 7 dias no Gold, com cerca de {trialMedia} de anúncio por nossa conta.{" "}
            {mediaPaidBy === "CLIENT"
              ? `Depois, a verba sugerida para o ${plan.name} é de ${price.media}/mês, paga direto ao Meta e ao Google.`
              : `Depois, o ${plan.name} já inclui ${price.media}/mês de anúncio.`}
          </p>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Criando sua conta…" : "Ativar teste grátis"}
          </Button>
        </div>
        <p className="px-1 text-[13px] leading-5 text-muted">A NEXAL só fala com quem clicou no seu anúncio. Nada de mensagens para listas compradas.</p>
      </aside>
    </form>
  );
}
