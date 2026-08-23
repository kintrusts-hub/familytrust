import "server-only";
import type { createClient } from "@/lib/supabase/server";

type DbClient = Awaited<ReturnType<typeof createClient>>;

// Couple pricing applies when a linked household member has their own
// unfinalized plan of the same bundle type — relies on the "household
// members can view linked plan status" RLS policy on `plans`
// (0001_init.sql), which already allows this SELECT across the two users.
//
// A joint-trust plan (trust_structure: "joint") is a single plan naming
// both spouses as co-grantors, not two linked plans — it must never be
// treated as another plan's discountable "partner" here.
export async function findPartnerPlanId(
  supabase: DbClient,
  plan: {
    id: string;
    plan_type: string;
    household_id: string | null;
    user_id: string;
    trust_structure?: string | null;
  }
): Promise<string | null> {
  if (!plan.household_id || plan.trust_structure === "joint") return null;

  const { data } = await supabase
    .from("plans")
    .select("id")
    .eq("household_id", plan.household_id)
    .eq("plan_type", plan.plan_type)
    .neq("user_id", plan.user_id)
    .neq("status", "finalized")
    .limit(1)
    .maybeSingle();

  return data?.id ?? null;
}
