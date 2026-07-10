import { requireAdmin } from "@/lib/dal";
import { inviteStaffMember } from "@/lib/invite-actions";
import { US_STATES } from "@/lib/usStates";
import { StatusBadge } from "@/components/status-badge";
import { Pagination, PAGE_SIZE } from "./pagination";

const PLAN_STATUSES = ["not_started", "in_progress", "ready", "finalized"];
const PLAN_TYPES = ["wills_bundle", "trusts_bundle"];

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; type?: string; state?: string; page?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);

  let query = supabase
    .from("plans")
    .select("id, user_id, plan_type, state_of_execution, status, created_at", { count: "exact" });
  if (params.status) query = query.eq("status", params.status);
  if (params.type) query = query.eq("plan_type", params.type);
  if (params.state) query = query.eq("state_of_execution", params.state.toUpperCase());
  query = query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const { data: plans, count, error } = await query;

  return (
    <main className="p-8">
      <h1 className="mb-1 text-xl font-semibold">Plans</h1>
      <p className="mb-6 text-sm text-gray-500">
        Visible because your account has <code>profiles.role = &apos;admin&apos;</code> — see the
        &quot;admins can view all plans&quot; policy in supabase/migrations/0005_roles.sql.
      </p>

      <form className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="block">
          Status
          <select name="status" defaultValue={params.status ?? ""} className="mt-1 block rounded border px-2 py-1.5">
            <option value="">All</option>
            {PLAN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Bundle
          <select name="type" defaultValue={params.type ?? ""} className="mt-1 block rounded border px-2 py-1.5">
            <option value="">All</option>
            {PLAN_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "wills_bundle" ? "Wills" : "Trusts"}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          State
          <select name="state" defaultValue={params.state ?? ""} className="mt-1 block rounded border px-2 py-1.5">
            <option value="">All</option>
            {US_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded bg-gray-900 px-3 py-1.5 text-white">
          Filter
        </button>
        {(params.status || params.type || params.state) && (
          <a href="/admin" className="text-gray-500 underline">
            Clear
          </a>
        )}
      </form>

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
              <td className="py-2">
                <StatusBadge status={plan.status} />
              </td>
              <td className="py-2">{new Date(plan.created_at).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!plans?.length && !error && <p className="mt-4 text-sm text-gray-500">No plans match.</p>}

      <Pagination basePath="/admin" searchParams={params} page={page} totalCount={count ?? 0} />

      <div className="mt-8 rounded border p-4">
        <h2 className="mb-1 font-medium">Invite staff</h2>
        <p className="mb-3 text-sm text-gray-500">
          Sends an invite email; their account gets <code>role = &apos;admin&apos;</code> automatically
          on signup.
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
