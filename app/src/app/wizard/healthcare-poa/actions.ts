"use server";

import { randomBytes, createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { buildHealthcarePoaPdf } from "@/lib/templates/healthcarePoaPdf";

export type ActionState = { success: boolean } | null;

export type HealthcarePoaAnswer = {
  powers?: string[];
  effective?: "immediately" | "incapacity";
};

const PRIMARY_ROLE = "healthcare_agent_primary";
const ALTERNATE_ROLE = "healthcare_agent_alternate";

async function getHealthcarePoaDocumentId(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  planId: string
): Promise<string> {
  const { data: document, error } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "healthcare_poa")
    .single();
  if (error || !document) throw new Error(error?.message ?? "Document not found");
  return document.id;
}

// Same pattern as wizard/poa: upsert into the normalized parties /
// document_party_roles tables, scoped to the healthcare_poa document.
export async function saveAgent(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const documentId = await getHealthcarePoaDocumentId(supabase, planId);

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

  revalidatePath("/wizard/healthcare-poa");
  return { success: true };
}

// Powers granted + effective-timing choice live in their own
// "healthcare_poa" intake_responses key, same pattern as wizard/poa's "poa".
export async function savePowers(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const powers = formData.getAll("powers").map((p) => String(p));
  const effective = formData.get("effective") === "immediately" ? "immediately" : "incapacity";
  const answer: HealthcarePoaAnswer = { powers, effective };

  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "healthcare_poa", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);

  revalidatePath("/wizard/healthcare-poa");
  return { success: true };
}

export async function generateHealthcarePoaDraft(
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
    .eq("document_type", "healthcare_poa")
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

  const { data: healthcarePoaResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "healthcare_poa")
    .maybeSingle();
  const healthcarePoaAnswer = (healthcarePoaResponse?.answer as HealthcarePoaAnswer) ?? {};
  const powers = healthcarePoaAnswer.powers ?? [];
  // Unlike the financial durable POA (defaults to immediate), a health care
  // agent conventionally only acts once the principal can't make or
  // communicate their own decisions — so this defaults to "incapacity".
  const durabilityStatement =
    healthcarePoaAnswer.effective === "immediately"
      ? "This health care power of attorney shall become effective immediately upon execution."
      : "This health care power of attorney shall become effective only when I am unable to make " +
        "or communicate my own health care decisions, as determined in the manner set forth by " +
        "applicable law.";

  const documentCode = `HPOA-${randomBytes(4).toString("hex")}`;
  const pdfBuffer = await buildHealthcarePoaPdf({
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
    answer_snapshot: { testator, primaryAgentName, alternateAgentName, healthcarePoaAnswer },
    document_code: documentCode,
  });
  if (versionError) throw new Error(versionError.message);

  await supabase.from("documents").update({ status: "ready" }).eq("id", document.id);

  revalidatePath("/wizard/healthcare-poa");
  revalidatePath("/dashboard");
  return { success: true };
}
