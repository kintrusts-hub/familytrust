import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// The RLT, pour-over will, Certificate of Trust, and Bill of Transfer are
// always generated together (lib/generation/trustBundle.ts) from the same
// grantor/assets/beneficiary/trustee/special-provisions answers, so an edit
// to any of those inputs goes stale across all four at once.
export const TRUST_BUNDLE_DOCUMENT_TYPES = [
  "rlt",
  "pour_over_will",
  "certificate_of_trust",
  "personal_property_assignment",
];

// Called whenever an answer feeding a document's content changes. Demotes
// that document (or set of documents, for the trust bundle) from "ready"
// back to "in_progress" so the dashboard's green READY badge stops implying
// the downloadable PDF reflects the latest answers when it was actually
// generated before this edit. Only downgrades documents currently "ready" —
// "not_started" has nothing to regenerate yet, and this never runs against
// documents.status "finalized"/"signed_reported" (this app doesn't set
// those values on documents today; see plans.status for the paid/finalized
// state that lib/planStatus.ts guards separately).
export async function markDocumentStale(
  supabase: SupabaseClient,
  planId: string,
  documentTypes: string | string[]
): Promise<void> {
  const types = Array.isArray(documentTypes) ? documentTypes : [documentTypes];
  await supabase
    .from("documents")
    .update({ status: "in_progress" })
    .eq("plan_id", planId)
    .in("document_type", types)
    .eq("status", "ready");
}
