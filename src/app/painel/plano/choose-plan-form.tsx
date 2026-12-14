"use client";

import { useActionState, useState } from "react";
import { Button, cx } from "@/components/ui";
import { choosePlanAction, type ActionResult } from "../actions";

export type PlanCard = { id: string; name: string; price: string; media: string; highlights: string[]; current: boolean };

export function ChoosePlanForm({ plans, initial, mediaPaidBy, simulated }: { plans: PlanCard[]; initial: string; mediaPaidBy: "CLIENT" | "NEXAL"; simulated: boolean }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(choosePlanAction, undefined);
  const [plan, setPlan] = useState(initial);
  const [method, setMethod] = useState<"PIX" | "CARD">("PIX");
  const selected = plans.find((p) => p.id === plan)!;
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="method" value={method} />
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((p) => {
          const on = p.id === plan;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => setPlan(p.id)}
              className={cx("flex cursor-pointer flex-col gap-3 rounded-2xl p-5 text-left", on ? "border-2 border-violet bg-brand-50" : "border border-line bg-white hover:bg-canvas")}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-display text-xl font-bold">{p.name}</span>
                {p.current && <span className="rounded-full bg-grow-50 px-2.5 py-0.5 text-xs font-bold text-grow-dark">Atual</span>}
              </span>
              <span className="font-display text-2xl font-extrabold">
                {p.price}
                <span className="text-sm font-medium text-muted">/mês</span>
              </span>
              <span className="text-[13px] text-muted">
                {mediaPaidBy === "CLIENT" ? `+ verba sugerida de ${p.media}/mês paga ao Meta e Google` : `com ${p.media} de anúncio inclusos`}
              </span>
              <ul className="flex flex-col gap-1.5 text-sm">
                {p.highlights.map((h) => (
                  <li key={h}>· {h}</li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">Forma de pagamento</legend>
        <div className="flex flex-wrap gap-2">
          {(["PIX", "CARD"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={method === m}
              onClick={() => setMethod(m)}
              className={cx("min-h-11 cursor-pointer rounded-full border px-5 text-sm font-semibold", method === m ? "border-brand bg-brand text-white" : "border-line bg-white")}
            >
              {m === "PIX" ? "Pix" : "Cartão de crédito"}
            </button>
          ))}
        </div>
        {method === "CARD" && simulated && <p className="text-[13px] text-muted">Modo simulado: o cartão é aprovado na hora, sem pedir os dados. O gateway real coleta o cartão numa tela segura dele.</p>}
      </fieldset>
      {state?.error && <p className="rounded-xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-grow-50 px-4 py-3 text-sm font-medium text-grow-dark">{state.ok}</p>}
      <Button type="submit" variant="primary" disabled={pending || selected.current} className="w-fit">
        {selected.current ? `Você já está no ${selected.name}` : pending ? "Gerando cobrança…" : `Assinar ${selected.name} por ${selected.price}/mês`}
      </Button>
    </form>
  );
}
