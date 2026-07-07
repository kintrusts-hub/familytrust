import { verifySession, signOut } from "@/lib/dal";
import { inviteHouseholdMember, resendInvite, cancelInvite } from "@/lib/invite-actions";
import { ProfileForm } from "./profile-form";
import { PasswordForm } from "./password-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { DangerZone } from "./danger-zone";
import { StatusBadge } from "@/components/status-badge";

export default async function SettingsPage() {
  const { user, supabase } = await verifySession();

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name, role, created_at, deletion_requested_at")
    .eq("id", user.id)
    .single();

  const firstName = profile?.first_name ?? "";
  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long" })
    : null;

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id, role")
    .eq("user_id", user.id)
    .maybeSingle();

  const { count: householdSize } = membership
    ? await supabase
        .from("household_members")
        .select("user_id", { count: "exact", head: true })
        .eq("household_id", membership.household_id)
    : { count: null };

  const { data: invites } = membership
    ? await supabase
        .from("household_invites")
        .select("id, email, status, invited_at")
        .eq("household_id", membership.household_id)
        .order("invited_at", { ascending: false })
    : { data: null };

  const { data: orders } = await supabase
    .from("orders")
    .select("id, bundle_type, amount_cents, currency, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <main className="space-y-8 p-8">
      <div>
        <h1 className="brand-heading text-xl font-semibold">
          Welcome{firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="text-muted break-words text-sm">{user.email}</p>
      </div>

      <div className="module-panel space-y-1 p-4 text-sm">
        <p>
          Role: <span className="uppercase">{profile?.role ?? "customer"}</span>
        </p>
        {memberSince && <p className="text-muted">Member since {memberSince}</p>}
      </div>

      <ProfileForm
        defaultFirstName={profile?.first_name ?? ""}
        defaultLastName={profile?.last_name ?? ""}
      />

      <div className="module-panel p-4">
        <h2 className="brand-heading mb-1 text-sm font-semibold">Household</h2>
        <p className="text-muted mb-3 text-sm">
          {membership
            ? `You're the ${membership.role} of a household with ${householdSize ?? 1} member(s).`
            : "You're not linked to a household yet — inviting someone below creates one."}
        </p>
        <form action={inviteHouseholdMember} className="flex gap-2">
          <input
            type="email"
            name="email"
            required
            placeholder="spouse@example.com"
            className="field-input flex-1 text-sm"
          />
          <button type="submit" className="btn-primary text-sm">
            Invite
          </button>
        </form>

        {invites && invites.length > 0 && (
          <ul className="mt-3 space-y-2 text-sm">
            {invites.map((invite) => (
              <li key={invite.id} className="flex items-center justify-between gap-3">
                <span className="truncate">{invite.email}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <StatusBadge status={invite.status} />
                  {invite.status === "pending" && (
                    <>
                      <form action={resendInvite}>
                        <input type="hidden" name="invite_id" value={invite.id} />
                        <button type="submit" className="text-muted text-xs underline">
                          Resend
                        </button>
                      </form>
                      <form action={cancelInvite}>
                        <input type="hidden" name="invite_id" value={invite.id} />
                        <button type="submit" className="text-muted text-xs underline">
                          Cancel
                        </button>
                      </form>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="module-panel p-4">
        <h2 className="brand-heading mb-2 text-sm font-semibold">Billing</h2>
        {orders?.length ? (
          <ul className="space-y-2 text-sm">
            {orders.map((order) => (
              <li key={order.id} className="flex items-center justify-between gap-3">
                <span>
                  {order.bundle_type.replaceAll("_", " ")} —{" "}
                  {new Date(order.created_at).toLocaleDateString()}
                </span>
                <span className="flex items-center gap-3">
                  <span>
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: order.currency.toUpperCase(),
                    }).format(order.amount_cents / 100)}
                  </span>
                  <span className="text-muted text-xs uppercase">{order.status}</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-sm">No orders yet.</p>
        )}
      </div>

      <PasswordForm />

      <div className="module-panel flex items-center justify-between p-4">
        <div>
          <h2 className="brand-heading text-sm font-semibold">Appearance</h2>
          <p className="text-muted text-sm">Switch between light and dark mode.</p>
        </div>
        <ThemeToggle />
      </div>

      <div className="module-panel p-4">
        <h2 className="brand-heading mb-2 text-sm font-semibold">Sign out</h2>
        <p className="text-muted mb-3 text-sm">Sign out of this device.</p>
        <form action={signOut}>
          <button type="submit" className="btn-secondary text-sm">
            Sign out
          </button>
        </form>
      </div>

      <DangerZone deletionRequestedAt={profile?.deletion_requested_at ?? null} />
    </main>
  );
}
