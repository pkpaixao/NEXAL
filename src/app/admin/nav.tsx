"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const items = [
  { href: "/admin", label: "Visão geral" },
  { href: "/admin/clientes", label: "Clientes" },
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 text-[15px] font-medium">
      {items.map((item) => {
        const active = item.href === "/admin" ? path === "/admin" : path.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cx("rounded-[10px] px-3.5 py-2.5", active ? "bg-brand-50 font-semibold text-brand" : "text-muted hover:bg-white")}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
