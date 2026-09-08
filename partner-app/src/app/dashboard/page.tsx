import { redirect } from "next/navigation";
import { verifyPartnerSession } from "@/lib/dal";
import { StatusBadge } from "@/components/status-badge";
import { DashboardNav } from "./dashboard-nav";
import { Pagination, PAGE_SIZE } from "./pagination";

const BUNDLE_LABELS: Record<string, string> = {
  wills_bundle: "Wills",
  trusts_bundle: "Trusts",
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ referral_page?: string }>;
}) {
  const { supabase, channelPartnerId, directorId } = await verifyPartnerSession();
  if (!channelPartnerId) {
    if (directorId) redirect("/dashboard/director");
    redirect("/sign-up?error=no-partner-account");
  }

  const params = await searchParams;
  const referralPage = Math.max(1, Number(params.referral_page) || 1);

  const [{ data: partner }, { data: allReferralCommissions }] = await Promise.all([
    supabase
      .from("channel_partners")
      .select("business_name, status, referral_code, referral_commission_percent")
      .eq("id", channelPartnerId)
      .single(),
    supabase
      .from("channel_partner_referral_commissions")
      .select("id, bundle_type, commission_cents, status, created_at")
      .eq("channel_partner_id", channelPartnerId)
      .order("created_at", { ascending: false }),
  ]);

  const referralCommissions = allReferralCommissions ?? [];
  const unpaidReferralCents = referralCommissions
    .filter((c) => c.status === "unpaid")
    .reduce((sum, c) => sum + c.commission_cents, 0);

  const referralRows = referralCommissions.slice((referralPage - 1) * PAGE_SIZE, referralPage * PAGE_SIZE);
  const referralLink = `${process.env.NEXT_PUBLIC_CUSTOMER_SITE_URL ?? "https://kintrusts.com"}/sign-up?ref=${partner?.referral_code}`;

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
      </div>

      {isOperational && (
        <>
          <section className="module-panel p-4">
            <h2 className="mb-1 text-sm font-medium">Your referral link</h2>
            <p className="text-muted mb-2 text-xs">
              Share this anywhere — no purchase needed. When someone signs up through it and pays,
              you earn a flat {partner?.referral_commission_percent}% commission automatically.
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
