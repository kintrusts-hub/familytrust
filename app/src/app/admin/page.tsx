import { requireAdmin, signOut } from "@/lib/dal";
import { inviteStaffMember } from "@/lib/invite-actions";

// Minimal admin view — proves the role gate + RLS "admins can view all
// plans" policy (supabase/migrations/0005_roles.sql) actually work
// end-to-end. Not a real admin dashboard: no actions, no user lookup, no
// pagination. Extend this once there's an actual admin workflow to support
// (e.g. reviewing orders, managing the legal-content ruleset).
export default async function AdminPage() {
  const { supabase } = await requireAdmin();

  const { data: plans, error } = await supabase
    .from("plans")
    .select("id, user_id, plan_type, state_of_execution, status, created_at")
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto max-w-4xl p-8">
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Admin — All Plans</h1>
        <form action={signOut}>
          <button type="submit" className="text-sm text-gray-500 underline">
            Sign out
          </button>
        </form>
      </div>
      <p className="mb-6 text-sm text-gray-500">
        Visible because your account has <code>profiles.role = &apos;admin&apos;</code> — see the
        &quot;admins can view all plans&quot; policy in
        supabase/migrations/0005_roles.sql.
      </p>

      {error && <p className="text-sm text-red-600">{error.message}</p>}

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-2">Plan ID</th>
            <th className="py-2">User ID</th>
            <th className="py-2">Type</th>
            <th className="py-2">State</th>
            <th className="py-2">Status</th>
            <th className="py-2">Created</th>
          </tr>
        </thead>
        <tbody>
          {plans?.map((plan) => (
            <tr key={plan.id} className="border-b">
              <td className="py-2 font-mono text-xs">{plan.id}</td>
              <td className="py-2 font-mono text-xs">{plan.user_id}</td>
              <td className="py-2">{plan.plan_type}</td>
              <td className="py-2">{plan.state_of_execution}</td>
              <td className="py-2 uppercase">{plan.status}</td>
              <td className="py-2">{new Date(plan.created_at).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!plans?.length && !error && (
        <p className="mt-4 text-sm text-gray-500">No plans yet.</p>
      )}

      <div className="mt-8 rounded border p-4">
        <h2 className="mb-1 font-medium">Invite staff</h2>
        <p className="mb-3 text-sm text-gray-500">
          Sends an invite email; their account gets <code>role = &apos;admin&apos;</code>{" "}
          automatically on signup.
        </p>
        <form action={inviteStaffMember} className="flex gap-2">
          <input
            type="email"
            name="email"
            required
            placeholder="staff@example.com"
            className="flex-1 rounded border px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded bg-black px-3 py-2 text-sm text-white">
            Invite
          </button>
        </form>
      </div>
    </main>
  );
}
