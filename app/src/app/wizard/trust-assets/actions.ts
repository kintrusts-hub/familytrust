"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { markDocumentStale, TRUST_BUNDLE_DOCUMENT_TYPES } from "@/lib/documentStatus";

export type ActionState = { success: boolean } | null;

export type TrustAssetsAnswer = {
  assets?: string[];
};

async function getAssetsAnswer(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  planId: string
): Promise<TrustAssetsAnswer> {
  const { data } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "trust_assets")
    .maybeSingle();
  return (data?.answer as TrustAssetsAnswer) ?? {};
}

async function saveAssetsAnswer(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  planId: string,
  answer: TrustAssetsAnswer
): Promise<void> {
  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "trust_assets", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);
}

// TRUSTS_REQUIREMENTS.md §7: v1 funding scope is "documents only" — this
// Schedule A is a plain descriptive list of intended assets, not a
// per-asset funding-status tracker (that's an explicitly deferred
// follow-on once the static version proves out).
export async function addAsset(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const description = String(formData.get("asset_description") || "").trim();
  if (!description) return { success: false };

  const existing = await getAssetsAnswer(supabase, planId);
  const assets = [...(existing.assets ?? []), description];
  await saveAssetsAnswer(supabase, planId, { assets });
  await markDocumentStale(supabase, planId, TRUST_BUNDLE_DOCUMENT_TYPES);

  revalidatePath("/wizard/trust-assets");
  return { success: true };
}

export async function removeAsset(formData: FormData): Promise<void> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const index = Number(formData.get("asset_index"));

  const existing = await getAssetsAnswer(supabase, planId);
  const assets = (existing.assets ?? []).filter((_, i) => i !== index);
  await saveAssetsAnswer(supabase, planId, { assets });
  await markDocumentStale(supabase, planId, TRUST_BUNDLE_DOCUMENT_TYPES);

  revalidatePath("/wizard/trust-assets");
}
