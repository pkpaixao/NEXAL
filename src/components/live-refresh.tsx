"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

/**
 * Atualiza a tela sozinha: rebusca os dados no servidor a cada `intervalSeconds`
 * enquanto a aba está visível, e na hora em que o usuário volta para a aba.
 */
export function LiveRefresh({ intervalSeconds = 30, lastSyncedAt }: { intervalSeconds?: number; lastSyncedAt: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      startTransition(() => router.refresh());
    };
    const id = window.setInterval(refresh, intervalSeconds * 1000);
    const tick = window.setInterval(() => setNow(Date.now()), 15000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(id);
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [intervalSeconds, router]);

  let label = "Aguardando a primeira leitura";
  if (lastSyncedAt) {
    const minutes = Math.max(0, Math.round((now - new Date(lastSyncedAt).getTime()) / 60000));
    label = minutes < 1 ? "Atualizado agora" : `Atualizado há ${minutes} min`;
  }

  return (
    <span className="inline-flex items-center gap-2 text-[13px] font-medium text-muted" aria-live="polite">
      <span className="relative flex size-2.5" aria-hidden="true">
        <span className={`absolute inline-flex h-full w-full rounded-full bg-grow opacity-60 ${pending ? "animate-ping" : ""}`} />
        <span className="relative inline-flex size-2.5 rounded-full bg-grow" />
      </span>
      Ao vivo · {label}
    </span>
  );
}
