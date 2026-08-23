"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { markDocumentStale, TRUST_BUNDLE_DOCUMENT_TYPES } from "@/lib/documentStatus";

export type ActionState = { success: boolean } | null;

const INITIAL_ROLE = "trustee_initial";
const SUCCESSOR_PRIMARY_ROLE = "trustee_successor_primary";
const SUCCESSOR_ALTERNATE_ROLE = "trustee_successor_alternate";

// Same normalized parties/document_party_roles pattern as wizard/executor,
// scoped to the plan's rlt document instead of last_will. One form covers
// all three trustee roles (initial + successor primary/alternate) rather
// than splitting into separate steps, since they're all named together in
// practice and none has the "who inherits" complexity that justified
// separate steps in the Wills flow.
export async function saveTrustees(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const { data: plan } = await supabase
    .from("plans")
    .select("trust_structure")
    .eq("id", planId)
    .maybeSingle();
  const isJoint = plan?.trust_structure === "joint";

  const { data: document, error: documentError } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "rlt")
    .single();
  if (documentError || !document) throw new Error(documentError?.message ?? "Document not found");
  const documentId: string = document.id;

  // priority_order disambiguates a joint trust's two co-trustees under the
  // same role (INITIAL_ROLE called twice, priority_order 0 and 1). Every
  // other role, and every individual-trust plan, always uses 0 — the
  // column's existing default — so this is a no-op for existing behavior.
  async function upsertRole(
    role: string,
    fullName: string,
    address: string,
    relationship: string,
    priorityOrder = 0
  ) {
    const { data: existingRole } = await supabase
      .from("document_party_roles")
      .select("id, party_id")
      .eq("document_id", documentId)
      .eq("role", role)
      .eq("priority_order", priorityOrder)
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
      .insert({ document_id: documentId, party_id: party.id, role, priority_order: priorityOrder });
    if (roleError) throw new Error(roleError.message);
  }

  const initialName = String(formData.get("initial_name") || "");
  const initialAddress = String(formData.get("initial_address") || "");
  const coInitialName = String(formData.get("co_initial_name") || "");
  const coInitialAddress = String(formData.get("co_initial_address") || "");
  const successorPrimaryName = String(formData.get("successor_primary_name") || "");
  const successorPrimaryAddress = String(formData.get("successor_primary_address") || "");
  const successorPrimaryRelationship = String(formData.get("successor_primary_relationship") || "");
  const successorAlternateName = String(formData.get("successor_alternate_name") || "");
  const successorAlternateAddress = String(formData.get("successor_alternate_address") || "");
  const successorAlternateRelationship = String(formData.get("successor_alternate_relationship") || "");

  if (initialName) await upsertRole(INITIAL_ROLE, initialName, initialAddress, "", 0);
  if (isJoint && coInitialName) await upsertRole(INITIAL_ROLE, coInitialName, coInitialAddress, "", 1);
  if (successorPrimaryName) {
    await upsertRole(
      SUCCESSOR_PRIMARY_ROLE,
      successorPrimaryName,
      successorPrimaryAddress,
      successorPrimaryRelationship
    );
  }
  if (successorAlternateName) {
    await upsertRole(
      SUCCESSOR_ALTERNATE_ROLE,
      successorAlternateName,
      successorAlternateAddress,
      successorAlternateRelationship
    );
  }
  await markDocumentStale(supabase, planId, TRUST_BUNDLE_DOCUMENT_TYPES);

  revalidatePath("/wizard/trust-trustee");
  return { success: true };
}
