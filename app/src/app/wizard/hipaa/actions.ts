"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { generateHipaaDocument } from "@/lib/generation/hipaa";
import { isPlanFinalized } from "@/lib/planStatus";
import { markDocumentStale } from "@/lib/documentStatus";

export type ActionState = { success: boolean } | null;

const ROLE = "hipaa_authorized";

async function getHipaaDocumentId(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  planId: string
): Promise<string> {
  const { data: document, error } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "hipaa_authorization")
    .single();
  if (error || !document) throw new Error(error?.message ?? "Document not found");
  return document.id;
}

// Unlike executor/guardian (fixed primary/alternate) this is an open-ended
// list — anyone can be named, so each person is its own document_party_roles
// row under the same "hipaa_authorized" role, added/removed independently.
export async function addAuthorizedPerson(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const fullName = String(formData.get("person_name") || "").trim();
  const relationship = String(formData.get("person_relationship") || "").trim();
  if (!fullName) return { success: false };

  const documentId = await getHipaaDocumentId(supabase, planId);
  const [firstName, ...rest] = fullName.split(/\s+/);
  const lastName = rest.join(" ") || firstName;

  const { data: party, error: partyError } = await supabase
    .from("parties")
    .insert({
      owner_user_id: user.id,
      first_name: firstName,
      last_name: lastName,
      relationship_label: relationship || null,
    })
    .select("id")
    .single();
  if (partyError || !party) throw new Error(partyError?.message ?? "Could not create party");

  const { error: roleError } = await supabase
    .from("document_party_roles")
    .insert({ document_id: documentId, party_id: party.id, role: ROLE });
  if (roleError) throw new Error(roleError.message);
  await markDocumentStale(supabase, planId, "hipaa_authorization");

  revalidatePath("/wizard/hipaa");
  return { success: true };
}

export async function removeAuthorizedPerson(formData: FormData): Promise<void> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const roleId = String(formData.get("role_id"));

  // RLS ("owner manages roles on own documents"-equivalent policy) scopes
  // this to the caller's own documents.
  const { error } = await supabase
    .from("document_party_roles")
    .delete()
    .eq("id", roleId)
    .eq("role", ROLE);
  if (error) throw new Error(error.message);
  await markDocumentStale(supabase, planId, "hipaa_authorization");

  revalidatePath("/wizard/hipaa");
}

export async function generateHipaaDraft(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const isDraft = !(await isPlanFinalized(supabase, planId));
  await generateHipaaDocument(supabase, { planId, userId: user.id, isDraft });

  revalidatePath("/wizard/hipaa");
  revalidatePath("/dashboard");
  return { success: true };
}
