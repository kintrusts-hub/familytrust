"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  PlansIcon,
  CustomersIcon,
  OrdersIcon,
  DocumentHealthIcon,
  HouseholdsIcon,
  LegalRulesIcon,
  ChannelPartnersIcon,
  DirectorsIcon,
  AnalyticsIcon,
} from "@/components/admin-icons";

const TABS = [
  { href: "/admin", label: "Plans", icon: PlansIcon },
  { href: "/admin/customers", label: "Customers", icon: CustomersIcon },
  { href: "/admin/orders", label: "Orders", icon: OrdersIcon },
  { href: "/admin/document-health", label: "Document Health", icon: DocumentHealthIcon },
  { href: "/admin/households", label: "Households", icon: HouseholdsIcon },
  { href: "/admin/legal-rules", label: "Legal Rules", icon: LegalRulesIcon },
  { href: "/admin/channel-partners", label: "Channel Partners", icon: ChannelPartnersIcon },
  { href: "/admin/directors", label: "Directors", icon: DirectorsIcon },
  { href: "/admin/analytics", label: "Analytics", icon: AnalyticsIcon },
];

// Client component (needs usePathname for active-tab highlighting) — the
// rest of the admin layout stays server-rendered; this is the one piece
// that needs to know the current URL. Previously a row of plain underlined
// text links with no way to tell which page you were on.
//
// fullNav is false for an attorney who isn't also a full admin — every tab
// besides Legal Rules leads to a page gated by requireAdmin() on its own,
// so showing them here would just be a dead end.
export function AdminNav({ fullNav }: { fullNav: boolean }) {
  const pathname = usePathname();
  const tabs = fullNav ? TABS : TABS.filter((t) => t.href === "/admin/legal-rules");

  return (
    <nav className="flex flex-wrap gap-1 border-b p-3">
      {tabs.map((tab) => {
        // "/admin" would match every route as a prefix, so it only counts as
        // active on an exact match; every other tab matches its own subtree
        // (e.g. /admin/customers/abc123 keeps "Customers" highlighted).
        const isActive = tab.href === "/admin" ? pathname === "/admin" : pathname.startsWith(tab.href);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              isActive ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
