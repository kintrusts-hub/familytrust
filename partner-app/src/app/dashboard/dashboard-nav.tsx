import Link from "next/link";

const TABS = [
  { href: "/dashboard", key: "partner" as const, label: "Channel Partner" },
  { href: "/dashboard/director", key: "director" as const, label: "Director" },
];

// Simpler than admin/nav.tsx's AdminNav — no usePathname needed, since each
// page already knows which tab is active server-side. Only ever rendered by
// the calling page when the account genuinely has both roles; a single-role
// account never sees this at all.
export function DashboardNav({ active }: { active: "partner" | "director" }) {
  return (
    <nav className="mb-2 flex gap-1 border-b pb-3" style={{ borderColor: "var(--color-border)" }}>
      {TABS.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          className={`rounded-md px-3 py-1.5 text-sm font-medium ${
            tab.key === active ? "bg-gray-900 text-white" : "text-muted hover:bg-gray-100"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
