import type { ClaimStatus, ItemStatus, ReportType } from "@/lib/types";

const STATUS_STYLES: Record<ItemStatus, string> = {
  open: "bg-blue-50 text-blue-700 ring-blue-600/20",
  claimed: "bg-amber-50 text-amber-700 ring-amber-600/20",
  returned: "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
};

export function StatusBadge({ status }: { status: ItemStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      {status}
    </span>
  );
}

export function TypeBadge({ type }: { type: ReportType }) {
  const style =
    type === "lost"
      ? "bg-white text-red-700 ring-red-200"
      : "bg-white text-emerald-700 ring-emerald-200";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {type}
    </span>
  );
}

const CLAIM_STYLES: Record<ClaimStatus, string> = {
  pending: "bg-blue-50 text-blue-700 ring-blue-600/20",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  rejected: "bg-neutral-100 text-neutral-600 ring-neutral-500/20",
};

export function ClaimBadge({ status }: { status: ClaimStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${CLAIM_STYLES[status]}`}
    >
      {status}
    </span>
  );
}
