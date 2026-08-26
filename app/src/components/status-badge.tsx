// Fixed semantic colors (not theme CSS vars) — matches how the rest of the
// app already handles state colors (e.g. text-red-600 for form errors):
// success/warning/neutral meaning should read the same in both themes,
// unlike brand chrome which is meant to swap.
const STATUS_STYLES: Record<string, string> = {
  not_started: "bg-gray-200 text-gray-700",
  in_progress: "bg-amber-100 text-amber-800",
  ready: "bg-green-100 text-green-800",
  draft: "bg-amber-100 text-amber-800",
  finalized: "bg-green-100 text-green-800",
  paid: "bg-green-100 text-green-800",
  signed_reported: "bg-green-100 text-green-800",
  pending: "bg-amber-100 text-amber-800",
  accepted: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800",
  refunded: "bg-gray-200 text-gray-700",
  awaiting_payment: "bg-amber-100 text-amber-800",
  cancelled: "bg-gray-200 text-gray-700",
  active: "bg-green-100 text-green-800",
  suspended: "bg-red-100 text-red-800",
  available: "bg-gray-200 text-gray-700",
  invited: "bg-amber-100 text-amber-800",
  redeemed: "bg-green-100 text-green-800",
  expired: "bg-gray-200 text-gray-700",
  unpaid: "bg-amber-100 text-amber-800",
  rejected: "bg-red-100 text-red-800",
};

const STATUS_LABELS: Record<string, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  ready: "Ready",
  draft: "Draft",
  finalized: "Finalized",
  paid: "Paid",
  signed_reported: "Signed",
  pending: "Pending",
  accepted: "Accepted",
  failed: "Failed",
  refunded: "Refunded",
  awaiting_payment: "Awaiting payment",
  cancelled: "Cancelled",
  active: "Active",
  suspended: "Suspended",
  available: "Available",
  invited: "Invited",
  redeemed: "Redeemed",
  expired: "Expired",
  unpaid: "Unpaid",
  rejected: "Rejected",
};

export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? "bg-gray-200 text-gray-700";
  const label = STATUS_LABELS[status] ?? status.replaceAll("_", " ");

  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase whitespace-nowrap ${style}`}
    >
      {label}
    </span>
  );
}
