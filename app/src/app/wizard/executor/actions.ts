"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { markDocumentStale } from "@/lib/documentStatus";

const PRIMARY_ROLE = "executor_primary";
const ALTERNATE_ROLE = "executor_alternate";

export type ActionState = { success: boolean } | null;

// Same pattern as wizard/household: upsert into the normalized parties /
// document_party_roles tables (TECHNICAL_SPEC.md §1) rather than a single
// answer blob, since a party can be named in multiple roles/documents.
// Takes/returns (prevState, result) to drive useActionState (submit-button.tsx).
export async function saveExecutor(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const { data: document, error: documentError } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "last_will")
    .single();
  if (documentError || !document) throw new Error(documentError?.message ?? "Document not found");
  const documentId: string = document.id;

  async function upsertRole(role: string, fullName: string, address: string, relationship: string) {
    const { data: existingRole } = await supabase
      .from("document_party_roles")
      .select("id, party_id")
      .eq("document_id", documentId)
      .eq("role", role)
      .maybeSingle();

    const [firstName, ...rest] = fullName.trim().split(/\s+/);
    const lastName = rest.join(" ") || firstName;
    const relationshipLabel = relationship || null;

    if (existingRole) {
      const { error } = await supabase
        .from("parties")
        .update({ first_name: firstName, last_name: lastName, address, relationship_label: relationshipLabel })
        .eq("id", existingRole.party_id);
      if (error) throw new Error(error.message);
      return;
    }

    const { data: party, error: partyError } = await supabase
      .from("parties")
      .insert({
        owner_user_id: user.id,
        first_name: firstName,
        last_name: lastName,
        address,
        relationship_label: relationshipLabel,
      })
      .select("id")
      .single();
    if (partyError || !party) throw new Error(partyError?.message ?? "Could not create party");

    const { error: roleError } = await supabase
      .from("document_party_roles")
      .insert({ document_id: documentId, party_id: party.id, role });
    if (roleError) throw new Error(roleError.message);
  }

  const primaryName = String(formData.get("primary_name") || "");
  const primaryAddress = String(formData.get("primary_address") || "");
  const primaryRelationship = String(formData.get("primary_relationship") || "");
  const alternateName = String(formData.get("alternate_name") || "");
  const alternateAddress = String(formData.get("alternate_address") || "");
  const alternateRelationship = String(formData.get("alternate_relationship") || "");

  if (primaryName) await upsertRole(PRIMARY_ROLE, primaryName, primaryAddress, primaryRelationship);
  if (alternateName) await upsertRole(ALTERNATE_ROLE, alternateName, alternateAddress, alternateRelationship);
  await markDocumentStale(supabase, planId, "last_will");

  revalidatePath("/wizard/executor");
  return { success: true };
}
