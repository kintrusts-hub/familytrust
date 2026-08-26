import { redirect } from "next/navigation";
import { verifyPartnerSession } from "@/lib/dal";
import { StatusBadge } from "@/components/status-badge";
import { TierBadge } from "@/components/tier-badge";
import { BuyCreditsForm } from "./buy-credits-form";
import { InviteForm } from "./invite-form";
import { DashboardNav } from "./dashboard-nav";
import { Pagination, PAGE_SIZE } from "./pagination";

const BUNDLE_LABELS: Record<string, string> = {
  wills_bundle: "Wills",
  trusts_bundle: "Trusts",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ purchases_page?: string; invites_page?: string; referral_page?: string }>;
}) {
  const { supabase, channelPartnerId, directorId } = await verifyPartnerSession();
  if (!channelPartnerId) {
    if (directorId) redirect("/dashboard/director");
    redirect("/sign-up?error=no-partner-account");
  }

  const params = await searchParams;
  const purchasesPage = Math.max(1, Number(params.purchases_page) || 1);
  const invitesPage = Math.max(1, Number(params.invites_page) || 1);
  const referralPage = Math.max(1, Number(params.referral_page) || 1);

  const [{ data: partner }, { data: allPurchases }, { data: allCredits }, { data: allReferralCommissions }] =
    await Promise.all([
      supabase
        .from("channel_partners")
        .select("business_name, current_tier, status, referral_code")
        .eq("id", channelPartnerId)
        .single(),
      supabase
        .from("partner_credit_purchases")
        .select("id, bundle_type, quantity, total_cents, reference_code, status, created_at")
        .eq("channel_partner_id", channelPartnerId)
        .order("created_at", { ascending: false }),
      supabase
        .from("partner_credits")
        .select("bundle_type, status, invited_email, invited_at, redeemed_at")
        .eq("channel_partner_id", channelPartnerId)
        .order("created_at", { ascending: false }),
      supabase
        .from("channel_partner_referral_commissions")
        .select("id, bundle_type, commission_cents, status, created_at")
        .eq("channel_partner_id", channelPartnerId)
        .order("created_at", { ascending: false }),
    ]);

  const purchases = allPurchases ?? [];
  const creditRows = allCredits ?? [];
  const invites = creditRows.filter((c) => c.status !== "available");
  const referralCommissions = allReferralCommissions ?? [];
  const summary = { available: 0, invited: 0, redeemed: 0, expired: 0 };
  for (const c of creditRows) {
    summary[c.status as keyof typeof summary]++;
  }
  const unpaidReferralCents = referralCommissions
    .filter((c) => c.status === "unpaid")
    .reduce((sum, c) => sum + c.commission_cents, 0);

  const purchaseRows = purchases.slice((purchasesPage - 1) * PAGE_SIZE, purchasesPage * PAGE_SIZE);
  const inviteRows = invites.slice((invitesPage - 1) * PAGE_SIZE, invitesPage * PAGE_SIZE);
  const referralRows = referralCommissions.slice((referralPage - 1) * PAGE_SIZE, referralPage * PAGE_SIZE);
  const referralLink = `${process.env.NEXT_PUBLIC_CUSTOMER_SITE_URL ?? "https://kintrusts.com"}/sign-up?ref=${partner?.referral_code}`;

  const paymentInstructions =
    process.env.PARTNER_PAYMENT_INSTRUCTIONS ?? "Payment instructions have not been configured yet — contact KinTrusts.";
  const isPending = partner?.status === "pending";
  const isRejected = partner?.status === "rejected";
  const isOperational = partner?.status === "active";

  return (
    <main className="space-y-6 p-8">
      {directorId && <DashboardNav active="partner" />}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{partner?.business_name}</h1>
          {partner?.referral_code && (
            <p className="text-muted text-xs">Your Partner Code: {partner.referral_code}</p>
          )}
          {isPending && (
            <p className="text-sm text-amber-700">
              Your account is pending approval — you&apos;ll be notified once it&apos;s active.
            </p>
          )}
          {isRejected && (
            <p className="text-sm text-red-600">
              Your application was not approved — contact KinTrusts if you believe this is a mistake.
            </p>
          )}
          {partner?.status === "suspended" && (
            <p className="text-sm text-red-600">
              Your account is currently suspended — contact KinTrusts if you believe this is a mistake.
            </p>
          )}
        </div>
        {partner && <TierBadge tier={partner.current_tier} />}
      </div>

      {isOperational && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="module-panel p-3">
              <p className="text-muted text-xs">Available credits</p>
              <p className="text-lg font-semibold">{summary.available}</p>
            </div>
            <div className="module-panel p-3">
              <p className="text-muted text-xs">Customer invites sent</p>
              <p className="text-lg font-semibold">{summary.invited}</p>
            </div>
            <div className="module-panel p-3">
              <p className="text-muted text-xs">Redeemed</p>
              <p className="text-lg font-semibold">{summary.redeemed}</p>
            </div>
            <div className="module-panel p-3">
              <p className="text-muted text-xs">Expired</p>
              <p className="text-lg font-semibold">{summary.expired}</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <BuyCreditsForm />
            <InviteForm />
          </div>

          <section className="module-panel p-4">
            <h2 className="mb-2 text-sm font-medium">How to pay</h2>
            <pre className="text-muted whitespace-pre-wrap text-xs">{paymentInstructions}</pre>
          </section>

          <section className="module-panel p-4">
            <h2 className="mb-1 text-sm font-medium">Your referral link</h2>
            <p className="text-muted mb-2 text-xs">
              Share this anywhere — no credit purchase needed. When someone signs up through it and
              later pays, you earn a commission automatically.
            </p>
            <p className="rounded bg-gray-50 p-2 font-mono text-xs break-all">{referralLink}</p>
            <p className="text-muted mt-2 text-xs">
              Unpaid referral commission:{" "}
              <span className="font-semibold text-black">
                {(unpaidReferralCents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })}
              </span>
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-sm font-medium">Purchase history</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left" style={{ borderColor: "var(--color-border)" }}>
                  <th className="py-2">Bundle</th>
                  <th className="py-2">Qty</th>
                  <th className="py-2">Total</th>
                  <th className="py-2">Reference code</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Requested</th>
                </tr>
              </thead>
              <tbody>
                {purchaseRows.map((p) => (
                  <tr key={p.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <td className="py-2">{BUNDLE_LABELS[p.bundle_type] ?? p.bundle_type}</td>
                    <td className="py-2">{p.quantity}</td>
                    <td className="py-2">
                      {(p.total_cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })}
                    </td>
                    <td className="py-2 font-mono text-xs">{p.reference_code}</td>
                    <td className="py-2">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="py-2">{new Date(p.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!purchases.length && <p className="text-muted mt-2 text-sm">No purchases yet.</p>}
            <Pagination
              basePath="/dashboard"
              searchParams={params}
              paramName="purchases_page"
              page={purchasesPage}
              totalCount={purchases.length}
            />
          </section>

          <section>
            <h2 className="mb-2 text-sm font-medium">Customer invites sent</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left" style={{ borderColor: "var(--color-border)" }}>
                  <th className="py-2">Bundle</th>
                  <th className="py-2">Email</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Invited</th>
                  <th className="py-2">Redeemed</th>
                </tr>
              </thead>
              <tbody>
                {inviteRows.map((c, i) => (
                  <tr key={i} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <td className="py-2">{BUNDLE_LABELS[c.bundle_type] ?? c.bundle_type}</td>
                    <td className="py-2">{c.invited_email ?? "—"}</td>
                    <td className="py-2">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-2">{c.invited_at ? new Date(c.invited_at).toLocaleDateString() : "—"}</td>
                    <td className="py-2">{c.redeemed_at ? new Date(c.redeemed_at).toLocaleDateString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!invites.length && <p className="text-muted mt-2 text-sm">No invites sent yet.</p>}
            <Pagination
              basePath="/dashboard"
              searchParams={params}
              paramName="invites_page"
              page={invitesPage}
              totalCount={invites.length}
            />
          </section>

          <section>
            <h2 className="mb-2 text-sm font-medium">Referral commissions</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left" style={{ borderColor: "var(--color-border)" }}>
                  <th className="py-2">Bundle</th>
                  <th className="py-2">Commission</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Recorded</th>
                </tr>
              </thead>
              <tbody>
                {referralRows.map((c) => (
                  <tr key={c.id} className="border-b" style={{ borderColor: "var(--color-border)" }}>
                    <td className="py-2">{BUNDLE_LABELS[c.bundle_type] ?? c.bundle_type}</td>
                    <td className="py-2 font-medium">
                      {(c.commission_cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })}
                    </td>
                    <td className="py-2">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-2">{new Date(c.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!referralCommissions.length && (
              <p className="text-muted mt-2 text-sm">
                No referral commission yet — this fills in once someone signs up through your link
                and pays.
              </p>
            )}
            <Pagination
              basePath="/dashboard"
              searchParams={params}
              paramName="referral_page"
              page={referralPage}
              totalCount={referralCommissions.length}
            />
          </section>
        </>
      )}
    </main>
  );
}
