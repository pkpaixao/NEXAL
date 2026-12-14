"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const items = [
  { href: "/painel", label: "Visão geral" },
  { href: "/painel/campanhas", label: "Campanhas" },
  { href: "/painel/conectar", label: "Contas de anúncio" },
  { href: "/painel/plano", label: "Plano e cobrança" },
] as const;

export function PanelNav() {
  const path = usePathname();
  return (
    <nav className="flex flex-row flex-wrap gap-1 text-[15px] font-medium md:flex-col">
      {items.map((item) => {
        const active = item.href === "/painel" ? path === "/painel" : path.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cx("rounded-[10px] px-3.5 py-3", active ? "bg-brand-50 font-semibold text-brand" : "text-muted hover:bg-canvas")}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
