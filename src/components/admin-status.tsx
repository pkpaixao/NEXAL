import { Badge } from "./ui";

const STATUS: Record<string, { tone: "green" | "purple" | "amber" | "red" | "gray"; label: string }> = {
  TRIALING: { tone: "green", label: "Teste" },
  ACTIVE: { tone: "purple", label: "Pagante" },
  PAST_DUE: { tone: "amber", label: "Pendente" },
  CANCELED: { tone: "red", label: "Cancelado" },
};

export function SubscriptionBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? { tone: "gray" as const, label: status };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
