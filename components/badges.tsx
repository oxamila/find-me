import { Badge } from "@/components/ui/badge";
import type { ClaimStatus, ItemStatus, ReportType } from "@/lib/types";

const STATUS_VARIANTS: Record<ItemStatus, "emerald" | "amber" | "secondary"> = {
  open: "emerald",
  claimed: "amber",
  returned: "secondary",
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  return <Badge variant={STATUS_VARIANTS[status]}>{status}</Badge>;
}

export function TypeBadge({ type }: { type: ReportType }) {
  return <Badge variant={type === "lost" ? "rose" : "sky"}>{type}</Badge>;
}

const CLAIM_VARIANTS: Record<ClaimStatus, "amber" | "emerald" | "rose"> = {
  pending: "amber",
  approved: "emerald",
  rejected: "rose",
};

export function ClaimBadge({ status }: { status: ClaimStatus }) {
  return <Badge variant={CLAIM_VARIANTS[status]}>{status}</Badge>;
}
