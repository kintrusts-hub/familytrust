"use server";

import { revalidatePath } from "next/cache";
import { requireAdminOrAttorney } from "@/lib/dal";
import { validateSourceUrl } from "@/lib/urlValidation";
import type { SupabaseClient } from "@supabase/supabase-js";

export type ActionState = { success: boolean; error?: string } | null;

// Shared by both approval paths — only one rule should be "approved" per
// (jurisdiction, document_type) at a time (lib/legalRules.ts relies on
// that; .maybeSingle() would throw on more than one match), so approving a
// new rule retires whichever rule currently holds that state+document type
// first, regardless of which path approves the new one.
async function retirePreviousApproval(
  supabase: SupabaseClient,
  jurisdictionId: string,
  documentType: string
): Promise<void> {
  const { error } = await supabase
    .from("document_type_rules")
    .update({ status: "retired" })
    .eq("jurisdiction_id", jurisdictionId)
    .eq("document_type", documentType)
    .eq("status", "approved");
  if (error) throw new Error(error.message);
}

// Written by the counsel-review process (0001_init.sql's document_type_rules
// comment) — every new rule starts as 'draft' regardless of who enters it,
// so nothing takes effect in generated documents (lib/legalRules.ts only
// reads status = 'approved') until a separate, deliberate approve step.
// requireAdminOrAttorney() lets a licensed attorney in too; RLS
// (0020_attorney_review.sql) is what actually restricts them to their own
// licensed_states — an out-of-scope insert fails there, not here.
export async function createRule(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdminOrAttorney();

  const stateCode = String(formData.get("state_code") || "").toUpperCase();
  const documentType = String(formData.get("document_type") || "");
  const citation = String(formData.get("rule_source_citation") || "").trim();
  if (!stateCode || !documentType || !citation) {
    return { success: false, error: "State, document type, and source citation are required." };
  }

  const sourceUrl = String(formData.get("rule_source_url") || "").trim();
  if (sourceUrl) {
    const validation = await validateSourceUrl(sourceUrl);
    if (!validation.ok) {
      return { success: false, error: `Source URL ${validation.detail} — fix or remove the link before saving.` };
    }
  }

  const { data: jurisdiction, error: jurisdictionError } = await supabase
    .from("jurisdictions")
    .select("id")
    .eq("state_code", stateCode)
    .single();
  if (jurisdictionError || !jurisdiction) {
    return { success: false, error: jurisdictionError?.message ?? "Unknown state." };
  }

  const witnessCountRaw = String(formData.get("witness_count") || "").trim();
  const minimumAgeRaw = String(formData.get("minimum_age") || "").trim();

  const { error } = await supabase.from("document_type_rules").insert({
    jurisdiction_id: jurisdiction.id,
    document_type: documentType,
    witness_count: witnessCountRaw ? Number(witnessCountRaw) : null,
    notarization_required: formData.get("notarization_required") === "on",
    self_proving_affidavit_available: formData.get("self_proving_affidavit_available") === "on",
    statutory_form_required: formData.get("statutory_form_required") === "on",
    statutory_form_text_ref: String(formData.get("statutory_form_text_ref") || "").trim() || null,
    holographic_wills_allowed: formData.get("holographic_wills_allowed") === "on",
    minimum_age: minimumAgeRaw ? Number(minimumAgeRaw) : null,
    rule_source_citation: citation,
    rule_source_url: sourceUrl || null,
    status: "draft",
  });
  if (error) return { success: false, error: error.message };

  revalidatePath("/admin", "layout");
  return { success: true };
}

// certification_id is required in practice: the DB trigger
// (0021_certification_required_for_approval.sql) rejects any update that
// sets status = 'approved' without one that (a) covers this exact
// document_type and (b) belongs to an attorney licensed in this
// jurisdiction — so a missing/mismatched certification surfaces as a thrown
// Postgres error here, not a silent no-op.
export async function approveRule(formData: FormData): Promise<void> {
  const { user, supabase } = await requireAdminOrAttorney();
  const ruleId = String(formData.get("rule_id"));
  const certificationId = String(formData.get("certification_id") || "");
  if (!certificationId) throw new Error("Select a certification that covers this document type first.");

  const { data: rule, error: ruleError } = await supabase
    .from("document_type_rules")
    .select("jurisdiction_id, document_type")
    .eq("id", ruleId)
    .single();
  if (ruleError || !rule) throw new Error(ruleError?.message ?? "Rule not found");

  await retirePreviousApproval(supabase, rule.jurisdiction_id, rule.document_type);

  const { error } = await supabase
    .from("document_type_rules")
    .update({
      status: "approved",
      certification_id: certificationId,
      reviewed_by: user.email ?? user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", ruleId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin", "layout");
}

// The second approval path (0023_admin_source_verification_approval.sql):
// an admin can approve directly against the government source already
// cited on the row, without waiting on an attorney certification. Still a
// real check, not a rubber stamp — the DB trigger requires rule_source_url
// to be populated (validateSourceUrl() already confirmed it resolves, back
// when createRule saved it) and requires the actor to actually be an admin,
// so an attorney can't use this as a shortcut around their own
// certification. Sets certification_id to null explicitly so this path can
// never be mistaken for an attorney-certified approval — approved_via (set
// by the trigger) is what the UI reads to label which one happened.
export async function adminApproveRule(formData: FormData): Promise<void> {
  const { user, isAdmin, supabase } = await requireAdminOrAttorney();
  if (!isAdmin) throw new Error("Only an admin can approve directly against a cited source.");
  const ruleId = String(formData.get("rule_id"));

  const { data: rule, error: ruleError } = await supabase
    .from("document_type_rules")
    .select("jurisdiction_id, document_type, rule_source_url")
    .eq("id", ruleId)
    .single();
  if (ruleError || !rule) throw new Error(ruleError?.message ?? "Rule not found");
  if (!rule.rule_source_url) {
    throw new Error("Add a source URL to this rule (via Add a rule) before approving it this way.");
  }

  await retirePreviousApproval(supabase, rule.jurisdiction_id, rule.document_type);

  const { error } = await supabase
    .from("document_type_rules")
    .update({
      status: "approved",
      certification_id: null,
      reviewed_by: user.email ?? user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", ruleId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin", "layout");
}

export async function retireRule(formData: FormData): Promise<void> {
  const { supabase } = await requireAdminOrAttorney();
  const ruleId = String(formData.get("rule_id"));

  const { error } = await supabase
    .from("document_type_rules")
    .update({ status: "retired" })
    .eq("id", ruleId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin", "layout");
}

// (document_type -> state codes) pulled out of AI-assisted research and held
// back from bulk-approve because each needs an actual legal judgment call,
// not just a source-URL check: LA's civil-law formalities differ structurally
// from the other 50 states across three document types; MA/NY have no
// living-will statute at all (placeholder content pending a policy decision);
// DE/UT advance-directive statutes were rewritten within the last ~18 months
// and the research flagged its own citations as low-confidence; the rest are
// narrower field-level uncertainties (an unconfirmed form-mandate reading, a
// witness/notary rule the research couldn't verify against primary text).
// Exported so the state page can label these rows instead of just silently
// skipping them.
export const BULK_APPROVE_SKIP: Record<string, string[]> = {
  last_will: ["LA"],
  pour_over_will: ["LA"],
  rlt: ["LA", "NY", "RI", "OK"],
  advance_directive: ["MA", "NY", "DE", "UT", "AL", "DC", "NM", "IA", "ID", "NE", "NH", "RI"],
  durable_poa: ["TN"],
  healthcare_poa: ["LA"],
};

export function isBulkApproveEligible(documentType: string, stateCode: string): boolean {
  return !(BULK_APPROVE_SKIP[documentType] ?? []).includes(stateCode);
}

type BulkRow = {
  id: string;
  document_type: string;
  jurisdiction_id: string;
  jurisdictions: { state_code: string } | null;
};

// Same admin-source-verification path as adminApproveRule (same trigger,
// same rule_source_url requirement, same approved_via label), just applied
// to every eligible draft row at once instead of one at a time — clicking
// through hundreds of individual rows in the table above doesn't scale.
// Scoped to one state when state_code is present (the per-state page's
// button), otherwise applies everywhere (the index page's button). Rows
// listed in BULK_APPROVE_SKIP are never touched by this action, regardless
// of scope — those still require the per-row "Approve (admin, via source)"
// button above, a deliberate manual act.
export async function bulkApproveSafeDrafts(formData: FormData): Promise<void> {
  const { user, isAdmin, supabase } = await requireAdminOrAttorney();
  if (!isAdmin) throw new Error("Only an admin can bulk-approve.");

  const stateCode = String(formData.get("state_code") || "").trim().toUpperCase();

  const { data, error } = await supabase
    .from("document_type_rules")
    .select("id, document_type, jurisdiction_id, jurisdictions(state_code)")
    .eq("status", "draft")
    .not("rule_source_url", "is", null);
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as unknown as BulkRow[];
  const eligible = rows.filter((row) => {
    const code = row.jurisdictions?.state_code;
    if (!code) return false;
    if (stateCode && code !== stateCode) return false;
    return isBulkApproveEligible(row.document_type, code);
  });

  for (const row of eligible) {
    await retirePreviousApproval(supabase, row.jurisdiction_id, row.document_type);
  }

  const ids = eligible.map((row) => row.id);
  if (ids.length) {
    const { error: updateError } = await supabase
      .from("document_type_rules")
      .update({
        status: "approved",
        certification_id: null,
        reviewed_by: user.email ?? user.id,
        reviewed_at: new Date().toISOString(),
      })
      .in("id", ids);
    if (updateError) throw new Error(updateError.message);
  }

  revalidatePath("/admin", "layout");
}
