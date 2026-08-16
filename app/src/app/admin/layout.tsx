import type { ReactNode } from "react";
import { requireAdminOrAttorney } from "@/lib/dal";
import { AdminNav } from "./nav";

// Shared chrome for every /admin/* page — before this, each admin page was
// an island with no way back to the others (legal-rules had no link to
// /admin at all). requireAdminOrAttorney() here means every admin route is
// gated even if a page under this layout forgets to call it itself.
//
// An attorney-only user (no profiles.role = 'admin') is let in here so they
// can reach /admin/legal-rules, but every other page under /admin still
// calls requireAdmin() itself (see admin/page.tsx, admin/customers, etc.),
// so they'd be bounced straight back to /dashboard if they tried one — this
// layout only decides who sees the nav shell, not who can use each page
// behind it. The nav itself hides those other tabs for a non-admin attorney
// (see AdminNav's fullNav prop) so it doesn't dangle links they can't use.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { isAdmin } = await requireAdminOrAttorney();

  return (
    <div>
      <AdminNav fullNav={isAdmin} />
      {children}
    </div>
  );
}
