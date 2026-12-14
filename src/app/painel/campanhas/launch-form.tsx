"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { launchCampaignAction, type ActionResult } from "../actions";

export function LaunchForm({ allowWhatsapp, disabledReason }: { allowWhatsapp: boolean; disabledReason?: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(launchCampaignAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      {state?.error && <p className="rounded-xl bg-danger-50 px-4 py-3 text-sm font-medium text-danger">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-grow-50 px-4 py-3 text-sm font-medium text-grow-dark">{state.ok}</p>}
      {disabledReason && <p className="text-sm text-muted">{disabledReason}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="objective" value="TRAFFIC" variant="primary" disabled={pending || !!disabledReason}>
          {pending ? "Publicando…" : "Publicar campanha no Instagram e Facebook"}
        </Button>
        {allowWhatsapp && (
          <Button type="submit" name="objective" value="WHATSAPP" variant="ghost" disabled={pending || !!disabledReason}>
            Publicar anúncio de clique para WhatsApp
          </Button>
        )}
      </div>
    </form>
  );
}
