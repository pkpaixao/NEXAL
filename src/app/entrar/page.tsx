import Link from "next/link";
import type { Metadata } from "next";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-night-gradient px-6 py-16">
      <div className="flex w-full max-w-md flex-col gap-7 rounded-3xl bg-white p-8 shadow-glow md:p-10">
        <Link href="/" aria-label="NEXAL, voltar ao início">
          <Logo />
        </Link>
        <div className="flex flex-col gap-1.5">
          <h1 className="font-display text-2xl font-bold">Entrar no painel</h1>
          <p className="text-sm text-muted">Acompanhe suas campanhas e seus resultados.</p>
        </div>
        <LoginForm />
        <p className="text-sm text-muted">
          Ainda não tem conta?{" "}
          <Link href="/cadastro" className="font-semibold text-brand">
            Comece o teste grátis
          </Link>
        </p>
      </div>
    </main>
  );
}
