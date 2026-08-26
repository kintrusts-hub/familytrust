// Trimmed to just the statuses this app's dashboard actually shows
// (purchases: awaiting_payment/paid/cancelled; credits: available/invited/
// redeemed/expired) — see ../app/src/components/status-badge.tsx for the
// full set used across the admin side.
const STATUS_STYLES: Record<string, string> = {
  awaiting_payment: "bg-amber-100 text-amber-800",
  paid: "bg-green-100 text-green-800",
  cancelled: "bg-gray-200 text-gray-700",
  available: "bg-gray-200 text-gray-700",
  invited: "bg-amber-100 text-amber-800",
  redeemed: "bg-green-100 text-green-800",
  expired: "bg-gray-200 text-gray-700",
  unpaid: "bg-amber-100 text-amber-800",
  pending: "bg-amber-100 text-amber-800",
  active: "bg-green-100 text-green-800",
  suspended: "bg-red-100 text-red-800",
  rejected: "bg-red-100 text-red-800",
};

const STATUS_LABELS: Record<string, string> = {
  awaiting_payment: "Awaiting payment",
  paid: "Paid",
  cancelled: "Cancelled",
  available: "Available",
  invited: "Invited",
  redeemed: "Redeemed",
  expired: "Expired",
  unpaid: "Unpaid",
  pending: "Pending",
  active: "Active",
  suspended: "Suspended",
  rejected: "Rejected",
};

export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? "bg-gray-200 text-gray-700";
  const label = STATUS_LABELS[status] ?? status.replaceAll("_", " ");

  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase whitespace-nowrap ${style}`}>
      {label}
    </span>
  );
}
