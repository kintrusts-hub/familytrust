import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

const FINALIZED_STATUSES = ["finalized", "signed_reported"];

// Once a plan is paid (status flips to "finalized" via the Stripe webhook,
// see api/stripe/webhook/route.ts) or the user has reported it signed,
// regenerating a document from the wizard must stay watermark-free.
// Without this check, revisiting an "Individual Documents" page (HIPAA,
// POA, etc.) after payment silently regenerates that one document as a
// draft again, reintroducing the watermark on an already-paid-for plan.
export async function isPlanFinalized(supabase: SupabaseClient, planId: string): Promise<boolean> {
  const { data: plan } = await supabase.from("plans").select("status").eq("id", planId).single();
  return !!plan && FINALIZED_STATUSES.includes(plan.status);
}
