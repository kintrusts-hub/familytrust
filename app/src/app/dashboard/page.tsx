import { verifySession, signOut } from "@/lib/dal";
import { startPlan } from "./actions";
import { inviteHouseholdMember } from "@/lib/invite-actions";

export default async function DashboardPage() {
  const { user, supabase } = await verifySession();

  const { data: plans } = await supabase
    .from("plans")
    .select("id, plan_type, state_of_execution, status, documents(id, document_type, status)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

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
    <main className="mx-auto max-w-2xl p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Your plans</h1>
          <p className="text-sm text-gray-500">{user.email}</p>
        </div>
        <form action={signOut}>
          <button type="submit" className="text-sm text-gray-500 underline">
            Sign out
          </button>
        </form>
      </div>

      {!plans?.length && (
        <form action={startPlan} className="space-y-3 rounded border p-4">
          <p className="text-sm">You don&apos;t have a plan yet. Start your Wills bundle:</p>
          <label className="block text-sm">
            State of execution (2-letter code)
            <input
              name="state"
              defaultValue="IL"
              maxLength={2}
              className="mt-1 w-24 rounded border px-2 py-1 uppercase"
            />
          </label>
          <button type="submit" className="rounded bg-black px-3 py-2 text-white">
            Start my Wills bundle
          </button>
        </form>
      )}

      {plans?.map((plan) => (
        <div key={plan.id} className="mb-4 rounded border p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-medium">
              {plan.plan_type === "wills_bundle" ? "Wills bundle" : "Trusts bundle"} —{" "}
              {plan.state_of_execution}
            </h2>
            <span className="text-xs uppercase text-gray-500">{plan.status}</span>
          </div>
          <ul className="space-y-1 text-sm">
            {plan.documents?.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between">
                <span>{doc.document_type.replaceAll("_", " ")}</span>
                <span className="text-xs uppercase text-gray-500">{doc.status}</span>
              </li>
            ))}
          </ul>
          <a
            href={`/wizard/household?plan=${plan.id}`}
            className="mt-3 inline-block text-sm underline"
          >
            Continue questionnaire →
          </a>
        </div>
      ))}

      <div className="mt-8 rounded border p-4">
        <h2 className="mb-1 font-medium">Household</h2>
        <p className="mb-3 text-sm text-gray-500">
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
