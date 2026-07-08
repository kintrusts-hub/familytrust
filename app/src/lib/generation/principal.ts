import "server-only";
import type { createClient } from "@/lib/supabase/server";

type DbClient = Awaited<ReturnType<typeof createClient>>;

export type PrincipalIdentity = { fullName: string; address: string };

// Wills-bundle plans store the principal's identity under question_key
// "testator" (wizard/household); trusts-bundle plans store it under
// "grantor" (wizard/trust-grantor). Documents shared between both bundles
// (POA, Healthcare POA, HIPAA, Advance Directive) look it up by plan_type
// so the same generator works for either bundle.
export async function getPrincipalIdentity(
  supabase: DbClient,
  planId: string,
  planType: string
): Promise<PrincipalIdentity> {
  const questionKey = planType === "trusts_bundle" ? "grantor" : "testator";
  const { data } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", questionKey)
    .maybeSingle();
  const answer = (data?.answer as { fullName?: string; address?: string }) ?? {};
  return { fullName: answer.fullName || "", address: answer.address || "" };
}
