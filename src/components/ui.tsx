import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-[10px] font-semibold transition min-h-11 px-5 text-[15px] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer";

export const buttonStyles = {
  primary: cx(buttonBase, "bg-brand-gradient text-white shadow-glow hover:brightness-110"),
  solid: cx(buttonBase, "bg-brand text-white hover:bg-violet"),
  ghost: cx(buttonBase, "bg-white text-ink border border-line hover:bg-canvas"),
  danger: cx(buttonBase, "bg-white text-danger border border-line hover:bg-danger-50"),
};

export function Button({ variant = "solid", className, ...props }: ComponentProps<"button"> & { variant?: keyof typeof buttonStyles }) {
  return <button className={cx(buttonStyles[variant], className)} {...props} />;
}

export function ButtonLink({ variant = "solid", className, ...props }: ComponentProps<typeof Link> & { variant?: keyof typeof buttonStyles }) {
  return <Link className={cx(buttonStyles[variant], className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"section">) {
  return <section className={cx("rounded-2xl border border-line bg-white p-6", className)} {...props} />;
}

const badgeTones = {
  green: "bg-grow-50 text-grow-dark",
  purple: "bg-brand-50 text-brand",
  gray: "bg-soft text-muted",
  amber: "bg-warn-50 text-warn",
  red: "bg-danger-50 text-danger",
};

export function Badge({ tone = "gray", children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return <span className={cx("inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold", badgeTones[tone])}>{children}</span>;
}

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-[13px] font-semibold">
      {label}
      {children}
      {hint && !error && <span className="text-xs font-normal text-muted">{hint}</span>}
      {error && <span className="text-xs font-medium text-danger">{error}</span>}
    </label>
  );
}

export const inputStyles =
  "w-full rounded-[10px] border border-line bg-white px-3.5 py-3 text-[15px] font-normal text-ink placeholder:text-muted/70 focus:border-violet focus:outline-2 focus:outline-violet";

export function PageTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1.5">
        {eyebrow && <span className="text-[13px] font-semibold text-muted">{eyebrow}</span>}
        <h1 className="font-display text-[28px] font-semibold leading-9">{title}</h1>
      </div>
      {children}
    </div>
  );
}

export function SimulatedNotice({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-violet/40 bg-brand-50/60 px-4 py-3 text-[13px] leading-5 text-brand">
      {children}
    </p>
  );
}
