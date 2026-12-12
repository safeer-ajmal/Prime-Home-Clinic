import { Badge } from "@/components/ui/badge";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "default" | "success" | "warning" | "danger" | "neutral" }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  APPROVED: { label: "Approved", variant: "success" },
  RESCHEDULED: { label: "Rescheduled", variant: "default" },
  COMPLETED: { label: "Completed", variant: "neutral" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
  ACTIVE: { label: "Active", variant: "success" },
  PENDING_PAYMENT: { label: "Pending Payment", variant: "warning" },
  PAID: { label: "Paid", variant: "success" },
  CREATED: { label: "Initiated", variant: "neutral" },
  FAILED: { label: "Failed", variant: "danger" },
  REFUNDED: { label: "Refunded", variant: "neutral" },
};

export function StatusBadge({ status }: { status: string }) {
  const entry = STATUS_MAP[status] ?? { label: status, variant: "neutral" as const };
  return <Badge variant={entry.variant}>{entry.label}</Badge>;
}
