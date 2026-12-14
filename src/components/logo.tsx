import { useId } from "react";

/** Símbolo NEXAL: anel de mira em gradiente + 3 barras de crescimento verdes. */
export function LogoMark({ size = 32 }: { size?: number }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4F46E5" />
          <stop offset="0.55" stopColor="#7C3AED" />
          <stop offset="1" stopColor="#C026D3" />
        </linearGradient>
        <linearGradient id={`${id}-bars`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#10B981" />
          <stop offset="1" stopColor="#5EEAD4" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="19" fill="none" stroke={`url(#${id}-ring)`} strokeWidth="4.5" />
      <path d="M24 1.5v7M24 39.5v7M1.5 24h7M39.5 24h7" stroke={`url(#${id}-ring)`} strokeWidth="4" strokeLinecap="round" />
      <rect x="15" y="25" width="4.5" height="8" rx="1.5" fill={`url(#${id}-bars)`} />
      <rect x="21.75" y="20" width="4.5" height="13" rx="1.5" fill={`url(#${id}-bars)`} />
      <rect x="28.5" y="15" width="4.5" height="18" rx="1.5" fill={`url(#${id}-bars)`} />
    </svg>
  );
}

export function Logo({ size = 32, light = false }: { size?: number; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size} />
      <span
        className={`font-display font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}
        style={{ fontSize: size * 0.72 }}
      >
        NEXAL
      </span>
    </span>
  );
}
