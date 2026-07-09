// Auto-compact number formatting for stat-tile values (dataviz skill:
// "value ... auto-compact: 1,284 / 12.9K / $4.2M") — full precision below
// 10,000, compact above so a stat tile never wraps.
export function formatCompactNumber(n: number): string {
  if (n < 10000) return n.toLocaleString("en-US");
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function formatCompactCurrency(cents: number): string {
  const dollars = cents / 100;
  if (dollars < 10000) {
    return dollars.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(dollars);
}

export function formatCurrency(cents: number): string {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}
