"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/dal";
import { validateSourceUrl } from "@/lib/urlValidation";

export type ActionState = { success: boolean; error?: string } | null;

// Written by the counsel-review process (0001_init.sql's document_type_rules
// comment) — every new rule starts as 'draft' regardless of who enters it,
// so nothing takes effect in generated documents (lib/legalRules.ts only
// reads status = 'approved') until a separate, deliberate approve step.
export async function createRule(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await requireAdmin();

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

// Only one rule should be "approved" per (jurisdiction, document_type) at a
// time — lib/legalRules.ts relies on that (.maybeSingle() would throw on
// more than one match), so approving a new rule retires whichever rule
// currently holds that state+document type first.
export async function approveRule(formData: FormData): Promise<void> {
  const { user, supabase } = await requireAdmin();
  const ruleId = String(formData.get("rule_id"));

  const { data: rule, error: ruleError } = await supabase
    .from("document_type_rules")
    .select("jurisdiction_id, document_type")
    .eq("id", ruleId)
    .single();
  if (ruleError || !rule) throw new Error(ruleError?.message ?? "Rule not found");

  const { error: retireError } = await supabase
    .from("document_type_rules")
    .update({ status: "retired" })
    .eq("jurisdiction_id", rule.jurisdiction_id)
    .eq("document_type", rule.document_type)
    .eq("status", "approved");
  if (retireError) throw new Error(retireError.message);

  const { error } = await supabase
    .from("document_type_rules")
    .update({ status: "approved", reviewed_by: user.email ?? user.id, reviewed_at: new Date().toISOString() })
    .eq("id", ruleId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin", "layout");
}

export async function retireRule(formData: FormData): Promise<void> {
  const { supabase } = await requireAdmin();
  const ruleId = String(formData.get("rule_id"));

  const { error } = await supabase
    .from("document_type_rules")
    .update({ status: "retired" })
    .eq("id", ruleId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin", "layout");
}
