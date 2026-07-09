"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { markDocumentStale } from "@/lib/documentStatus";

const RESIDUARY_SHARE_TYPE = "residuary";
const SPECIFIC_ITEM_SHARE_TYPE = "specific_item";
const PERCENTAGE_SHARE_TYPE = "percentage";

export type ActionState = { success: boolean } | null;

async function getLastWillDocumentId(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  planId: string
): Promise<string> {
  const { data: document, error } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "last_will")
    .single();
  if (error || !document) throw new Error(error?.message ?? "Document not found");
  return document.id;
}

async function upsertBeneficiaryParty(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  ownerUserId: string,
  existingPartyId: string | null,
  fullName: string,
  address: string,
  relationship: string
): Promise<string> {
  const [firstName, ...rest] = fullName.trim().split(/\s+/);
  const lastName = rest.join(" ") || firstName;
  const relationshipLabel = relationship || null;

  if (existingPartyId) {
    const { error } = await supabase
      .from("parties")
      .update({ first_name: firstName, last_name: lastName, address, relationship_label: relationshipLabel })
      .eq("id", existingPartyId);
    if (error) throw new Error(error.message);
    return existingPartyId;
  }

  const { data: party, error: partyError } = await supabase
    .from("parties")
    .insert({
      owner_user_id: ownerUserId,
      first_name: firstName,
      last_name: lastName,
      address,
      relationship_label: relationshipLabel,
    })
    .select("id")
    .single();
  if (partyError || !party) throw new Error(partyError?.message ?? "Could not create party");
  return party.id;
}

// Same normalized-tables pattern as wizard/executor and wizard/guardian, but
// the beneficiary lives in `bequests` (TECHNICAL_SPEC.md §1) rather than
// document_party_roles, since a bequest also carries a share_type/asset
// description alongside the party reference.
export async function saveResiduaryBeneficiary(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const fullName = String(formData.get("beneficiary_name") || "");
  const address = String(formData.get("beneficiary_address") || "");
  const relationship = String(formData.get("beneficiary_relationship") || "");
  if (!fullName) return { success: false };

  const documentId = await getLastWillDocumentId(supabase, planId);

  const { data: existingBequest } = await supabase
    .from("bequests")
    .select("id, party_id")
    .eq("document_id", documentId)
    .eq("share_type", RESIDUARY_SHARE_TYPE)
    .maybeSingle();

  const partyId = await upsertBeneficiaryParty(
    supabase,
    user.id,
    existingBequest?.party_id ?? null,
    fullName,
    address,
    relationship
  );

  if (!existingBequest) {
    const { error } = await supabase.from("bequests").insert({
      document_id: documentId,
      party_id: partyId,
      asset_description: "The residue of my estate",
      share_type: RESIDUARY_SHARE_TYPE,
      share_value: "100%",
    });
    if (error) throw new Error(error.message);
  }
  await markDocumentStale(supabase, planId, "last_will");

  revalidatePath("/wizard/beneficiary");
  return { success: true };
}

// A percentage share lets the same asset be split across multiple bequest
// rows (e.g. a property left 50/50 to two children) — add one row per
// beneficiary with their own percentage, all sharing the same item text.
export async function addSpecificBequest(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const assetDescription = String(formData.get("asset_description") || "");
  const fullName = String(formData.get("beneficiary_name") || "");
  const address = String(formData.get("beneficiary_address") || "");
  const relationship = String(formData.get("beneficiary_relationship") || "");
  const sharePercentageRaw = String(formData.get("share_percentage") || "").trim();
  if (!assetDescription || !fullName) return { success: false };

  let shareType: string = SPECIFIC_ITEM_SHARE_TYPE;
  let shareValue: string | null = null;
  if (sharePercentageRaw) {
    const percentage = Number(sharePercentageRaw);
    if (!Number.isFinite(percentage) || percentage <= 0 || percentage > 100) {
      return { success: false };
    }
    shareType = PERCENTAGE_SHARE_TYPE;
    shareValue = `${percentage}%`;
  }

  const documentId = await getLastWillDocumentId(supabase, planId);
  const partyId = await upsertBeneficiaryParty(supabase, user.id, null, fullName, address, relationship);

  const { error } = await supabase.from("bequests").insert({
    document_id: documentId,
    party_id: partyId,
    asset_description: assetDescription,
    share_type: shareType,
    share_value: shareValue,
  });
  if (error) throw new Error(error.message);
  await markDocumentStale(supabase, planId, "last_will");

  revalidatePath("/wizard/beneficiary");
  return { success: true };
}

export async function removeSpecificBequest(formData: FormData): Promise<void> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const bequestId = String(formData.get("bequest_id"));

  // RLS ("owner manages bequests on own documents") scopes this to the
  // caller's own documents, so no separate ownership check is needed here.
  // Excludes the residuary row, which is managed by saveResiduaryBeneficiary.
  const { error } = await supabase
    .from("bequests")
    .delete()
    .eq("id", bequestId)
    .neq("share_type", RESIDUARY_SHARE_TYPE);
  if (error) throw new Error(error.message);
  await markDocumentStale(supabase, planId, "last_will");

  revalidatePath("/wizard/beneficiary");
}
