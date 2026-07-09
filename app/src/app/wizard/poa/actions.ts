"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { generateDurablePoaDocument } from "@/lib/generation/durablePoa";
import { isPlanFinalized } from "@/lib/planStatus";
import { markDocumentStale } from "@/lib/documentStatus";

export type ActionState = { success: boolean } | null;

export type PoaAnswer = {
  powers?: string[];
  effective?: "immediately" | "incapacity";
};

const PRIMARY_ROLE = "agent_poa_primary";
const ALTERNATE_ROLE = "agent_poa_alternate";

async function getPoaDocumentId(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  planId: string
): Promise<string> {
  const { data: document, error } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "durable_poa")
    .single();
  if (error || !document) throw new Error(error?.message ?? "Document not found");
  return document.id;
}

// Same pattern as wizard/executor: upsert into the normalized parties /
// document_party_roles tables, scoped to the durable_poa document instead of
// last_will.
export async function saveAgent(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const documentId = await getPoaDocumentId(supabase, planId);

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
  await markDocumentStale(supabase, planId, "durable_poa");

  revalidatePath("/wizard/poa");
  return { success: true };
}

// Powers granted + durability choice live in their own "poa" intake_responses
// key (same pattern as wizard/household's "family") — freeform to this
// document, no other role in the system needs to join against them.
export async function savePowers(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const powers = formData.getAll("powers").map((p) => String(p));
  const effective = formData.get("effective") === "incapacity" ? "incapacity" : "immediately";
  const answer: PoaAnswer = { powers, effective };

  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "poa", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);
  await markDocumentStale(supabase, planId, "durable_poa");

  revalidatePath("/wizard/poa");
  return { success: true };
}

export async function generatePoaDraft(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const isDraft = !(await isPlanFinalized(supabase, planId));
  await generateDurablePoaDocument(supabase, { planId, userId: user.id, isDraft });

  revalidatePath("/wizard/poa");
  revalidatePath("/dashboard");
  return { success: true };
}
