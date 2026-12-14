import { Badge } from "./ui";

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { tone: "green" | "gray" | "amber" | "red" | "purple"; label: string }> = {
    ACTIVE: { tone: "green", label: "No ar" },
    PAUSED: { tone: "amber", label: "Pausada" },
    ENDED: { tone: "gray", label: "Encerrada" },
    REJECTED: { tone: "red", label: "Reprovada" },
    DRAFT: { tone: "gray", label: "Rascunho" },
  };
  const s = map[status] ?? { tone: "gray" as const, label: status };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
