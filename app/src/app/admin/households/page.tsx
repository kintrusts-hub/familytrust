import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";

type MemberRow = { household_id: string; user_id: string; role: string };
type InviteRow = { household_id: string; email: string; status: string; invited_at: string };
type PlanRow = { household_id: string | null; plan_type: string; status: string };

export default async function HouseholdsPage() {
  await requireAdmin();
  const admin = createServiceRoleClient();

  const [{ data: userList }, { data: profiles }, { data: households }, { data: members }, { data: invites }, { data: plans }] =
    await Promise.all([
      admin.auth.admin.listUsers({ perPage: 1000 }),
      admin.from("profiles").select("id, first_name, last_name"),
      admin.from("households").select("id, created_at").order("created_at", { ascending: false }),
      admin.from("household_members").select("household_id, user_id, role"),
      admin.from("household_invites").select("household_id, email, status, invited_at"),
      admin.from("plans").select("household_id, plan_type, status"),
    ]);

  const emailById = new Map((userList?.users ?? []).map((u) => [u.id, u.email]));
  const nameById = new Map(
    (profiles ?? []).map((p) => [p.id, [p.first_name, p.last_name].filter(Boolean).join(" ")])
  );
  const displayName = (userId: string) => nameById.get(userId) || emailById.get(userId) || userId.slice(0, 8);

  const membersByHousehold = new Map<string, MemberRow[]>();
  for (const m of (members ?? []) as MemberRow[]) {
    const list = membersByHousehold.get(m.household_id) ?? [];
    list.push(m);
    membersByHousehold.set(m.household_id, list);
  }
  const invitesByHousehold = new Map<string, InviteRow[]>();
  for (const inv of (invites ?? []) as InviteRow[]) {
    if (inv.status !== "pending") continue;
    const list = invitesByHousehold.get(inv.household_id) ?? [];
    list.push(inv);
    invitesByHousehold.set(inv.household_id, list);
  }
  const plansByHousehold = new Map<string, PlanRow[]>();
  for (const p of (plans ?? []) as PlanRow[]) {
    if (!p.household_id) continue;
    const list = plansByHousehold.get(p.household_id) ?? [];
    list.push(p);
    plansByHousehold.set(p.household_id, list);
  }

  const rows = (households ?? []).filter((h) => (membersByHousehold.get(h.id)?.length ?? 0) > 1 || (invitesByHousehold.get(h.id)?.length ?? 0) > 0);
  const soloCount = (households ?? []).length - rows.length;

  return (
    <main className="p-8">
      <h1 className="mb-1 text-xl font-semibold">Households</h1>
      <p className="mb-6 text-sm text-gray-500">
        {rows.length} multi-member or pending-invite households · {soloCount} solo households not shown.
      </p>

      <div className="space-y-4">
        {rows.map((h) => (
          <div key={h.id} className="rounded border p-4 text-sm">
            <p className="mb-2 text-xs text-gray-500">
              Household {h.id.slice(0, 8)} · created {new Date(h.created_at).toLocaleDateString()}
            </p>

            <p className="mb-1 font-medium">Members</p>
            <ul className="mb-2 list-inside list-disc">
              {(membersByHousehold.get(h.id) ?? []).map((m) => (
                <li key={m.user_id}>
                  <Link href={`/admin/customers/${m.user_id}`} className="underline">
                    {displayName(m.user_id)}
                  </Link>{" "}
                  — {m.role}
                </li>
              ))}
            </ul>

            {(invitesByHousehold.get(h.id) ?? []).length > 0 && (
              <>
                <p className="mb-1 font-medium">Pending invites</p>
                <ul className="mb-2 list-inside list-disc text-amber-700">
                  {(invitesByHousehold.get(h.id) ?? []).map((inv, i) => (
                    <li key={i}>
                      {inv.email} — invited {new Date(inv.invited_at).toLocaleDateString()}
                    </li>
                  ))}
                </ul>
              </>
            )}

            {(plansByHousehold.get(h.id) ?? []).length > 0 && (
              <>
                <p className="mb-1 font-medium">Plans</p>
                <ul className="list-inside list-disc">
                  {(plansByHousehold.get(h.id) ?? []).map((p, i) => (
                    <li key={i}>
                      {p.plan_type} — {p.status}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ))}
      </div>

      {!rows.length && <p className="text-sm text-gray-500">No multi-member households yet.</p>}
    </main>
  );
}
