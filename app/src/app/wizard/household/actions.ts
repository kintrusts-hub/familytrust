"use server";

import { randomBytes, createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { buildLastWillHtml } from "@/lib/templates/lastWill";
import { renderPdf } from "@/lib/docraptor";

// Saves into intake_responses per TECHNICAL_SPEC.md §1 (normalized answers
// table for save-and-resume). Only the "testator" question in this first
// slice — executor/guardian/beneficiary steps are follow-on wizard pages,
// not built yet; the generation API falls back to placeholder text for them.
export async function saveHousehold(formData: FormData) {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const answer = {
    fullName: String(formData.get("full_name") || ""),
    address: String(formData.get("address") || ""),
  };

  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "testator", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);

  await supabase.from("plans").update({ status: "in_progress" }).eq("id", planId);

  revalidatePath("/wizard/household");
}

// Vertical-slice document generation: reuses the prototype/ pipeline (tagged
// PDF, page numbering, watermark, footer document ID) but wired to real
// Supabase data instead of a static sample file. Executor/guardian/
// beneficiary steps aren't built yet, so those fields fall back to
// placeholder text — this proves the pipeline, not the full questionnaire.
export async function generateDraft(formData: FormData) {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const { data: plan, error: planError } = await supabase
    .from("plans")
    .select("id, state_of_execution")
    .eq("id", planId)
    .single();
  if (planError || !plan) throw new Error(planError?.message ?? "Plan not found");

  const { data: document, error: documentError } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "last_will")
    .single();
  if (documentError || !document) throw new Error(documentError?.message ?? "Document not found");

  const { data: testatorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "testator")
    .maybeSingle();
  const testator = (testatorResponse?.answer as { fullName?: string; address?: string }) ?? {};

  // Fall back to the prototype's IL defaults if the counsel-approved ruleset
  // (TECHNICAL_SPEC.md §3) hasn't been seeded for this state yet.
  let rule = { witness_count: 2, self_proving_affidavit_available: true };
  const { data: jurisdiction } = await supabase
    .from("jurisdictions")
    .select("id")
    .eq("state_code", plan.state_of_execution)
    .maybeSingle();
  if (jurisdiction) {
    const { data: ruleRow } = await supabase
      .from("document_type_rules")
      .select("witness_count, self_proving_affidavit_available")
      .eq("jurisdiction_id", jurisdiction.id)
      .eq("document_type", "last_will")
      .eq("status", "approved")
      .maybeSingle();
    if (ruleRow) rule = ruleRow;
  }

  const documentCode = `WIL-${randomBytes(4).toString("hex")}`;
  const html = buildLastWillHtml({
    data: {
      testatorName: testator.fullName || "[Not yet provided]",
      testatorAddress: testator.address || "[Not yet provided]",
      stateOfExecution: plan.state_of_execution,
      primaryExecutorName: "[none named yet]",
      alternateExecutorName: "[none named yet]",
      primaryGuardianName: "[none named yet]",
      beneficiarySummary: "[none named yet]",
      bequests: [],
    },
    rule,
    documentCode,
    isDraft: true,
  });

  const pdfBuffer = await renderPdf(html, { test: true });
  const pdfHash = createHash("sha256").update(pdfBuffer).digest("hex");
  const storageKey = `${user.id}/${document.id}/${documentCode}.pdf`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(storageKey, pdfBuffer, { contentType: "application/pdf", upsert: true });
  if (uploadError) throw new Error(uploadError.message);

  const { count } = await supabase
    .from("document_versions")
    .select("id", { count: "exact", head: true })
    .eq("document_id", document.id);

  const { error: versionError } = await supabase.from("document_versions").insert({
    document_id: document.id,
    version_number: (count ?? 0) + 1,
    status: "draft",
    pdf_storage_key: storageKey,
    pdf_hash: pdfHash,
    answer_snapshot: { testator },
    document_code: documentCode,
  });
  if (versionError) throw new Error(versionError.message);

  await supabase.from("documents").update({ status: "ready" }).eq("id", document.id);

  revalidatePath("/wizard/household");
  revalidatePath("/dashboard");
}
