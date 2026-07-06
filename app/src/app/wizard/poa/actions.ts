"use server";

import { randomBytes, createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { buildDurablePoaPdf } from "@/lib/templates/durablePoaPdf";

export type ActionState = { success: boolean } | null;

export const POA_POWERS = [
  "Real property transactions",
  "Tangible personal property transactions",
  "Banking and other financial institution transactions",
  "Business operating transactions",
  "Insurance and annuity transactions",
  "Retirement plan transactions",
  "Tax matters",
  "Gifts",
  "Claims and litigation",
  "Personal and family maintenance",
] as const;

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

  revalidatePath("/wizard/poa");
  return { success: true };
}

export async function generatePoaDraft(_prevState: ActionState, formData: FormData): Promise<ActionState> {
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
    .eq("document_type", "durable_poa")
    .single();
  if (documentError || !document) throw new Error(documentError?.message ?? "Document not found");

  const { data: testatorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "testator")
    .maybeSingle();
  const testator = (testatorResponse?.answer as { fullName?: string; address?: string }) ?? {};

  const { data: partyRoles } = await supabase
    .from("document_party_roles")
    .select("role, parties(first_name, last_name)")
    .eq("document_id", document.id)
    .in("role", [PRIMARY_ROLE, ALTERNATE_ROLE]);
  const partyRolesTyped = (partyRoles ?? []) as unknown as {
    role: string;
    parties: { first_name: string; last_name: string } | null;
  }[];
  const fullName = (p: { first_name: string; last_name: string } | null) =>
    p ? `${p.first_name} ${p.last_name}`.trim() : "";
  const byRole = (role: string) => fullName(partyRolesTyped.find((r) => r.role === role)?.parties ?? null);
  const primaryAgentName = byRole(PRIMARY_ROLE);
  const alternateAgentName = byRole(ALTERNATE_ROLE);

  const { data: poaResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "poa")
    .maybeSingle();
  const poaAnswer = (poaResponse?.answer as PoaAnswer) ?? {};
  const powers = poaAnswer.powers ?? [];
  const durabilityStatement =
    poaAnswer.effective === "incapacity"
      ? "This power of attorney shall become effective only upon my incapacity, as determined in " +
        "the manner set forth by applicable law."
      : "This power of attorney shall become effective immediately upon execution and shall not " +
        "be affected by my subsequent disability or incapacity.";

  const documentCode = `POA-${randomBytes(4).toString("hex")}`;
  const pdfBuffer = await buildDurablePoaPdf({
    data: {
      principalName: testator.fullName || "[Not yet provided]",
      principalAddress: testator.address || "[Not yet provided]",
      stateOfExecution: plan.state_of_execution,
      primaryAgentName: primaryAgentName || "[none named yet]",
      alternateAgentName: alternateAgentName || "[none named yet]",
      powers,
      durabilityStatement,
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
    answer_snapshot: { testator, primaryAgentName, alternateAgentName, poaAnswer },
    document_code: documentCode,
  });
  if (versionError) throw new Error(versionError.message);

  await supabase.from("documents").update({ status: "ready" }).eq("id", document.id);

  revalidatePath("/wizard/poa");
  revalidatePath("/dashboard");
  return { success: true };
}
