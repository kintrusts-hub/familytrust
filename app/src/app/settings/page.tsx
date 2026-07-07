import { verifySession, signOut } from "@/lib/dal";
import { inviteHouseholdMember } from "@/lib/invite-actions";
import { ProfileForm } from "./profile-form";
import { PasswordForm } from "./password-form";
import { ThemeToggle } from "@/components/theme-toggle";

export default async function SettingsPage() {
  const { user, supabase } = await verifySession();

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name, last_name, role, created_at")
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
    </main>
  );
}
