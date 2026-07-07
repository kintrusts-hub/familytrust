import { verifySession, signOut } from "@/lib/dal";
import { ProfileForm } from "./profile-form";
import { PasswordForm } from "./password-form";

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

      <PasswordForm />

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
