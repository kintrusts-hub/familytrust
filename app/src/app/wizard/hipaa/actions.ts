"use server";

import { randomBytes, createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { buildHipaaPdf } from "@/lib/templates/hipaaPdf";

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

  revalidatePath("/wizard/hipaa");
  return { success: true };
}

export async function removeAuthorizedPerson(formData: FormData): Promise<void> {
  const { supabase } = await verifySession();
  const roleId = String(formData.get("role_id"));

  // RLS ("owner manages roles on own documents"-equivalent policy) scopes
  // this to the caller's own documents.
  const { error } = await supabase
    .from("document_party_roles")
    .delete()
    .eq("id", roleId)
    .eq("role", ROLE);
  if (error) throw new Error(error.message);

  revalidatePath("/wizard/hipaa");
}

export async function generateHipaaDraft(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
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
    .eq("document_type", "hipaa_authorization")
    .single();
  if (documentError || !document) throw new Error(documentError?.message ?? "Document not found");

  const { data: testatorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "testator")
    .maybeSingle();
  const testator = (testatorResponse?.answer as { fullName?: string; address?: string }) ?? {};

  const { data: roles } = await supabase
    .from("document_party_roles")
    .select("id, parties(first_name, last_name, relationship_label)")
    .eq("document_id", document.id)
    .eq("role", ROLE);
  const rolesTyped = (roles ?? []) as unknown as {
    id: string;
    parties: { first_name: string; last_name: string; relationship_label: string | null } | null;
  }[];
  const authorizedPersons = rolesTyped
    .filter((r) => r.parties)
    .map((r) => ({
      name: `${r.parties!.first_name} ${r.parties!.last_name}`.trim(),
      relationship: r.parties!.relationship_label ?? "",
    }));

  const documentCode = `HIP-${randomBytes(4).toString("hex")}`;
  const pdfBuffer = await buildHipaaPdf({
    data: {
      patientName: testator.fullName || "[Not yet provided]",
      patientAddress: testator.address || "[Not yet provided]",
      stateOfExecution: plan.state_of_execution,
      authorizedPersons,
    },
    documentCode,
    isDraft: true,
  });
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
    answer_snapshot: { testator, authorizedPersons },
    document_code: documentCode,
  });
  if (versionError) throw new Error(versionError.message);

  await supabase.from("documents").update({ status: "ready" }).eq("id", document.id);

  revalidatePath("/wizard/hipaa");
  revalidatePath("/dashboard");
  return { success: true };
}
