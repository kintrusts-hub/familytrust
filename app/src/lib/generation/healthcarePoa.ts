import "server-only";
import { randomBytes, createHash } from "node:crypto";
import type { createClient } from "@/lib/supabase/server";
import { buildHealthcarePoaPdf } from "@/lib/templates/healthcarePoaPdf";
import { getPrincipalIdentity } from "@/lib/generation/principal";
import { getDocumentTypeRule } from "@/lib/legalRules";
import type { HealthcarePoaAnswer } from "@/app/wizard/healthcare-poa/actions";

type DbClient = Awaited<ReturnType<typeof createClient>>;

const PRIMARY_ROLE = "healthcare_agent_primary";
const ALTERNATE_ROLE = "healthcare_agent_alternate";

export async function generateHealthcarePoaDocument(
  supabase: DbClient,
  { planId, userId, isDraft }: { planId: string; userId: string; isDraft: boolean }
): Promise<void> {
  const { data: plan, error: planError } = await supabase
    .from("plans")
    .select("id, state_of_execution, plan_type")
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

  const testator = await getPrincipalIdentity(supabase, planId, plan.plan_type);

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
  const durabilityStatement =
    healthcarePoaAnswer.effective === "immediately"
      ? "This health care power of attorney shall become effective immediately upon execution."
      : "This health care power of attorney shall become effective only when I am unable to make " +
        "or communicate my own health care decisions, as determined in the manner set forth by " +
        "applicable law.";

  const rule = await getDocumentTypeRule(supabase, plan.state_of_execution, "healthcare_poa");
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
    isDraft,
    notarizationRequired: rule.notarizationRequired,
    witnessCount: rule.witnessCount,
  });
  const pdfHash = createHash("sha256").update(pdfBuffer).digest("hex");
  const storageKey = `${userId}/${document.id}/${documentCode}.pdf`;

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
    status: isDraft ? "draft" : "final",
    pdf_storage_key: storageKey,
    pdf_hash: pdfHash,
    answer_snapshot: { testator, primaryAgentName, alternateAgentName, healthcarePoaAnswer },
    document_code: documentCode,
  });
  if (versionError) throw new Error(versionError.message);

  await supabase.from("documents").update({ status: "ready" }).eq("id", document.id);
}
