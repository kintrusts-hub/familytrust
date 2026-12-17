import { redirect } from "next/navigation";
import { verifyPartnerSession } from "@/lib/dal";
import { StatusBadge } from "@/components/status-badge";
import { DashboardNav } from "../dashboard-nav";
import { Pagination, PAGE_SIZE } from "../pagination";
import { InviteTeamPartnerForm } from "./invite-team-partner-form";
import { ApproveTeamPartnerButton } from "./approve-team-partner-button";
import { RejectTeamPartnerButton } from "./reject-team-partner-button";
import { InviteTeamLeadForm } from "./invite-team-lead-form";
import { ApproveTeamLeadButton } from "./approve-team-lead-button";
import { RejectTeamLeadButton } from "./reject-team-lead-button";

const BUNDLE_LABELS: Record<string, string> = {
  wills_bundle: "Wills",
  trusts_bundle: "Trusts",
};

const formatCurrency = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

// Read-only — marking a payout paid stays an admin-only action
// (app/src/app/admin/directors/actions.ts's markCommissionPaid).
export default async function DirectorDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ partners_page?: string; commission_page?: string }>;
}) {
  const { supabase, channelPartnerId, directorId } = await verifyPartnerSession();
  if (!directorId) redirect("/dashboard");

  const params = await searchParams;
  const partnersPage = Math.max(1, Number(params.partners_page) || 1);
  const commissionPage = Math.max(1, Number(params.commission_page) || 1);

  const [{ data: director }, { data: allPartners }, { data: allPayouts }, { data: childDirectors }] =
    await Promise.all([
      supabase
        .from("directors")
        .select("business_name, override_commission_percent, status, parent_director_id")
        .eq("id", directorId)
        .single(),
      supabase
        .from("channel_partners")
        .select("id, business_name, status")
        .eq("director_id", directorId),
      supabase
        .from("director_commission_payouts")
        .select("channel_partner_id, bundle_type, commission_cents, status, created_at, paid_at")
        .eq("director_id", directorId)
        .order("created_at", { ascending: false }),
      // Present only for a Director — a Team Lead has none. Visibility
      // comes from the "directors can view child directors" RLS policy
      // (0034_partner_program_flat_referral_and_hierarchy.sql).
      supabase
        .from("directors")
        .select("id, business_name, override_commission_percent, status")
        .eq("parent_director_id", directorId),
    ]);

  const partners = allPartners ?? [];
  const payouts = allPayouts ?? [];
  const networkTeamLeads = childDirectors ?? [];
  const activeTeamLeads = networkTeamLeads.filter((d) => d.status === "active");
  const isProgramLead = activeTeamLeads.length > 0;
  const isTopLevelDirector = !!director && director.parent_director_id == null;
  const partnerNameById = new Map(partners.map((p) => [p.id, p.business_name]));
  const unpaidTotalCents = payouts.filter((p) => p.status === "unpaid").reduce((sum, p) => sum + p.commission_cents, 0);

  const partnerRows = partners.slice((partnersPage - 1) * PAGE_SIZE, partnersPage * PAGE_SIZE);
  const payoutRows = payouts.slice((commissionPage - 1) * PAGE_SIZE, commissionPage * PAGE_SIZE);

  return (
    <main className="space-y-6 p-8">
      {channelPartnerId && <DashboardNav active="director" />}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">
            {director?.business_name} — {isTopLevelDirector ? "Director" : "Team Lead"}
          </h1>
          <p className="text-muted text-sm">Override commission: {director?.override_commission_percent}%</p>
        </div>
        {director?.status === "suspended" && <StatusBadge status="suspended" />}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="module-panel p-3">
          <p className="text-muted text-xs">Partners you oversee</p>
          <p className="text-lg font-semibold">{partners.length}</p>
        </div>
        {isProgramLead && (
          <div className="module-panel p-3">
            <p className="text-muted text-xs">Team Leads in your network</p>
            <p className="text-lg font-semibold">{activeTeamLeads.length}</p>
          </div>
        )}
        <div className="module-panel p-3">
          <p className="text-muted text-xs">Unpaid commission</p>
          <p className="text-lg font-semibold">{formatCurrency(unpaidTotalCents)}</p>
        </div>
      </div>

      {isTopLevelDirector && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium">Your Team Leads</h2>
          {networkTeamLeads.length > 0 && (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left" style={{ borderColor: "var(--color-border)" }}>
                  <th className="py-2">Business</th>
                  <th className="py-2">Override %</th>
                  <th className="py-2">Status</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {networkTeamLeads.map((d) => (
                  <tr key={d.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <td className="py-2">{d.business_name}</td>
                    <td className="py-2">{d.override_commission_percent}%</td>
                    <td className="py-2">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="py-2">
                      {d.status === "pending" && (
                        <div className="flex items-center gap-2">
                          <ApproveTeamLeadButton teamLeadId={d.id} />
                          <RejectTeamLeadButton teamLeadId={d.id} />
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <InviteTeamLeadForm />
        </section>
      )}

      {director?.status === "active" && <InviteTeamPartnerForm />}

      <section>
        <h2 className="mb-2 text-sm font-medium">Partners you oversee</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: "var(--color-border)" }}>
              <th className="py-2">Business</th>
              <th className="py-2">Status</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {partnerRows.map((p) => (
              <tr key={p.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <td className="py-2">{p.business_name}</td>
                <td className="py-2">
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-2">
                  {p.status === "pending" && (
                    <div className="flex items-center gap-2">
                      <ApproveTeamPartnerButton partnerId={p.id} />
                      <RejectTeamPartnerButton partnerId={p.id} />
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!partners.length && (
          <p className="text-muted mt-2 text-sm">
            No partners assigned to you yet — invite one above, or ask KinTrusts to assign an existing
            partner to you.
          </p>
        )}
        <Pagination
          basePath="/dashboard/director"
          searchParams={params}
          paramName="partners_page"
          page={partnersPage}
          totalCount={partners.length}
        />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium">Commission history</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left" style={{ borderColor: "var(--color-border)" }}>
              <th className="py-2">Partner</th>
              <th className="py-2">Bundle</th>
              <th className="py-2">Commission</th>
              <th className="py-2">Status</th>
              <th className="py-2">Recorded</th>
            </tr>
          </thead>
          <tbody>
            {payoutRows.map((p, i) => (
              <tr key={i} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                <td className="py-2">{partnerNameById.get(p.channel_partner_id) ?? "—"}</td>
                <td className="py-2">{BUNDLE_LABELS[p.bundle_type] ?? p.bundle_type}</td>
                <td className="py-2 font-medium">{formatCurrency(p.commission_cents)}</td>
                <td className="py-2">
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-2">{new Date(p.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!payouts.length && (
          <p className="text-muted mt-2 text-sm">
            No commission yet — this fills in as your {isProgramLead ? "network's" : "team's"} referred
            customers pay.
          </p>
        )}
        <Pagination
          basePath="/dashboard/director"
          searchParams={params}
          paramName="commission_page"
          page={commissionPage}
          totalCount={payouts.length}
        />
      </section>
    </main>
  );
}
