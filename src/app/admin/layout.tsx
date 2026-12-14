import Link from "next/link";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { logoutAction } from "../actions-auth";
import { AdminNav } from "./nav";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/admin" aria-label="NEXAL, painel administrativo">
              <Logo size={28} />
            </Link>
            <Badge tone="purple">Administrador</Badge>
            <AdminNav />
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted">{admin.name}</span>
            <form action={logoutAction}>
              <button className="cursor-pointer font-semibold text-brand">Sair</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-7 px-6 py-8">{children}</main>
    </div>
  );
}
