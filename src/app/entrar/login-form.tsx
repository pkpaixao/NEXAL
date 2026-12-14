"use client";

import { useActionState } from "react";
import { loginAction, type FormState } from "../actions-auth";
import { Button, Field, inputStyles } from "@/components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-5">
      {state?.error && <p className="rounded-xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger">{state.error}</p>}
      <Field label="E-mail">
        <input name="email" type="email" autoComplete="email" defaultValue={state?.values?.email} className={inputStyles} required />
      </Field>
      <Field label="Senha">
        <input name="password" type="password" autoComplete="current-password" className={inputStyles} required />
      </Field>
      <Button type="submit" variant="primary" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
