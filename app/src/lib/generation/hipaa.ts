import "server-only";
import { randomBytes, createHash } from "node:crypto";
import type { createClient } from "@/lib/supabase/server";
import { buildHipaaPdf } from "@/lib/templates/hipaaPdf";

type DbClient = Awaited<ReturnType<typeof createClient>>;

const ROLE = "hipaa_authorized";

export async function generateHipaaDocument(
  supabase: DbClient,
  { planId, userId, isDraft }: { planId: string; userId: string; isDraft: boolean }
): Promise<void> {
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
    isDraft,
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
    answer_snapshot: { testator, authorizedPersons },
    document_code: documentCode,
  });
  if (versionError) throw new Error(versionError.message);

  await supabase.from("documents").update({ status: "ready" }).eq("id", document.id);
}
