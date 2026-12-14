"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession } from "@/lib/session";
import { registerBusiness, signupSchema, SignupError, verifyLogin } from "@/lib/services/onboarding";

export type FormState = { error?: string; fieldErrors?: Record<string, string>; values?: Record<string, string> } | undefined;

export async function signupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData.entries()) as Record<string, string>;
  const parsed = signupSchema.safeParse(raw);
  const values = { ...raw };
  delete values.password; // nunca devolver a senha para o formulário
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      fieldErrors[key] ??= issue.message;
    }
    return { fieldErrors, values };
  }
  let user;
  try {
    user = await registerBusiness(parsed.data);
  } catch (e) {
    if (e instanceof SignupError || e instanceof Error) return { error: e.message, values };
    throw e;
  }
  await createSession({ userId: user.id, role: "CLIENT" });
  redirect("/painel/conectar?novo=1");
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const user = await verifyLogin(email, password);
  if (!user) return { error: "E-mail ou senha incorretos.", values: { email } };
  await createSession({ userId: user.id, role: user.role === "ADMIN" ? "ADMIN" : "CLIENT" });
  redirect(user.role === "ADMIN" ? "/admin" : "/painel");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
