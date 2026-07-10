import { TIER_DISCOUNT_PERCENT, type PartnerTier } from "@/lib/channelPartners";

// Deliberately not StatusBadge — tier is a categorical identity (which
// bracket a partner is in), not a good/bad state, so it doesn't belong in
// the semantic green/amber/red status palette (dataviz skill: status colors
// are reserved and shouldn't be reused for "series/category N").
const TIER_STYLES: Record<PartnerTier, string> = {
  bronze: "bg-orange-100 text-orange-800",
  silver: "bg-gray-200 text-gray-700",
  gold: "bg-yellow-100 text-yellow-800",
  platinum: "bg-indigo-100 text-indigo-800",
};

export function TierBadge({ tier }: { tier: string }) {
  const t = tier as PartnerTier;
  const style = TIER_STYLES[t] ?? "bg-gray-200 text-gray-700";
  const discount = TIER_DISCOUNT_PERCENT[t];

  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase whitespace-nowrap ${style}`}>
      {tier}
      {discount !== undefined && ` · ${discount}% off`}
    </span>
  );
}
