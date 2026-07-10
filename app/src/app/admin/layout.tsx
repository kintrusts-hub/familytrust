import Link from "next/link";
import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/dal";

// Shared chrome for every /admin/* page — before this, each admin page was
// an island with no way back to the others (legal-rules had no link to
// /admin at all). requireAdmin() here means every admin route is gated even
// if a page under this layout forgets to call it itself.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();

  return (
    <div>
      <nav className="flex gap-4 border-b p-4 text-sm">
        <Link href="/admin" className="font-medium underline">
          Plans
        </Link>
        <Link href="/admin/customers" className="font-medium underline">
          Customers
        </Link>
        <Link href="/admin/orders" className="font-medium underline">
          Orders
        </Link>
        <Link href="/admin/document-health" className="font-medium underline">
          Document Health
        </Link>
        <Link href="/admin/households" className="font-medium underline">
          Households
        </Link>
        <Link href="/admin/legal-rules" className="font-medium underline">
          Legal Rules
        </Link>
        <Link href="/admin/analytics" className="font-medium underline">
          Analytics
        </Link>
      </nav>
      {children}
    </div>
  );
}
