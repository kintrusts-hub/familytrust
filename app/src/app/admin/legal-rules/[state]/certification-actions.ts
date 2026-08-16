"use server";

import { revalidatePath } from "next/cache";
import { requireAdminOrAttorney } from "@/lib/dal";

export type CertificationActionState = { success: boolean; error?: string } | null;

// Plenty for a signed PDF letter; keeps this a plain FormData upload
// instead of needing multipart/chunked handling.
const MAX_LETTER_BYTES = 10 * 1024 * 1024;

// Only a registered attorney can author a certification under their own
// identity — an admin with no attorneys row can still see and use existing
// certifications when approving (see actions.ts's approveRule), but can't
// create new ones, since a certification is supposed to trace to a real
// license, not just admin access. The DB trigger
// (0021_certification_required_for_approval.sql) is the actual backstop if
// this check is ever bypassed; this is just a clean error message instead
// of a raw Postgres exception.
export async function createCertification(
  _prevState: CertificationActionState,
  formData: FormData
): Promise<CertificationActionState> {
  const { supabase, attorney } = await requireAdminOrAttorney();
  if (!attorney) {
    return { success: false, error: "Only a registered attorney can upload a certification letter." };
  }

  const stateCode = String(formData.get("state_code") || "").toUpperCase();
  if (!attorney.licensedStates.includes(stateCode)) {
    return { success: false, error: `You aren't listed as licensed in ${stateCode}.` };
  }

  const documentTypes = formData.getAll("document_types").map(String).filter(Boolean);
  if (!documentTypes.length) {
    return { success: false, error: "Select at least one document type this letter covers." };
  }

  const signedDate = String(formData.get("signed_date") || "");
  if (!signedDate) {
    return { success: false, error: "Date signed is required." };
  }

  const letter = formData.get("letter");
  if (!(letter instanceof File) || letter.size === 0) {
    return { success: false, error: "Attach the signed letter." };
  }
  if (letter.type && letter.type !== "application/pdf") {
    return { success: false, error: "The letter must be a PDF." };
  }
  if (letter.size > MAX_LETTER_BYTES) {
    return { success: false, error: "The letter is too large (10MB max)." };
  }

  const { data: jurisdiction, error: jurisdictionError } = await supabase
    .from("jurisdictions")
    .select("id")
    .eq("state_code", stateCode)
    .single();
  if (jurisdictionError || !jurisdiction) {
    return { success: false, error: jurisdictionError?.message ?? "Unknown state." };
  }

  const notes = String(formData.get("notes") || "").trim();

  const safeName = letter.name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
  const storageKey = `${attorney.id}/${Date.now()}-${safeName}`;
  const { error: uploadError } = await supabase.storage
    .from("attorney-certifications")
    .upload(storageKey, letter, { contentType: "application/pdf" });
  if (uploadError) return { success: false, error: uploadError.message };

  const { error } = await supabase.from("rule_certifications").insert({
    attorney_id: attorney.id,
    jurisdiction_id: jurisdiction.id,
    document_types: documentTypes,
    letter_storage_key: storageKey,
    signed_date: signedDate,
    notes: notes || null,
  });
  if (error) return { success: false, error: error.message };

  revalidatePath("/admin/legal-rules");
  return { success: true };
}
