import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/dal";
import { AdminNav } from "./nav";

// Shared chrome for every /admin/* page — before this, each admin page was
// an island with no way back to the others (legal-rules had no link to
// /admin at all). requireAdmin() here means every admin route is gated even
// if a page under this layout forgets to call it itself.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin();

  return (
    <div>
      <AdminNav />
      {children}
    </div>
  );
}
