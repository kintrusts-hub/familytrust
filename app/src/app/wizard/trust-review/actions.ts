"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { generateTrustBundleDocuments } from "@/lib/generation/trustBundle";
import { isPlanFinalized } from "@/lib/planStatus";

export type ActionState = { success: boolean } | null;

// TRUSTS_REQUIREMENTS.md §4/§5: the RLT, its pour-over will, and a
// Certificate of Trust are never sold or generated separately — one click
// produces all three document_versions rows. The actual data-gathering and
// PDF-build logic lives in lib/generation/trustBundle.ts so the Stripe
// webhook can call the same code path (isDraft: false) after payment.
export async function generateTrustDraft(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const isDraft = !(await isPlanFinalized(supabase, planId));
  await generateTrustBundleDocuments(supabase, { planId, userId: user.id, isDraft });

  revalidatePath("/wizard/trust-review");
  revalidatePath("/dashboard");
  return { success: true };
}
