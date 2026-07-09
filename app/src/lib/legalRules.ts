import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type DocumentTypeRule = {
  witnessCount: number;
  notarizationRequired: boolean;
  selfProvingAffidavitAvailable: boolean;
};

// Per-document-type fallback used until an attorney-reviewed rule is
// approved for a given state (see /admin/legal-rules and
// supabase/migrations/0001_init.sql's document_type_rules table comment:
// "written by the counsel-review process, not end users"). These match
// what each PDF template hardcoded before this lookup existed, so a state
// with no approved rule yet renders exactly as it always has — only an
// approved rule changes the output.
const DEFAULT_RULES: Record<string, DocumentTypeRule> = {
  last_will: { witnessCount: 2, notarizationRequired: false, selfProvingAffidavitAvailable: true },
  durable_poa: { witnessCount: 0, notarizationRequired: true, selfProvingAffidavitAvailable: false },
  healthcare_poa: { witnessCount: 0, notarizationRequired: true, selfProvingAffidavitAvailable: false },
  advance_directive: { witnessCount: 0, notarizationRequired: true, selfProvingAffidavitAvailable: false },
  rlt: { witnessCount: 0, notarizationRequired: true, selfProvingAffidavitAvailable: false },
  pour_over_will: { witnessCount: 2, notarizationRequired: false, selfProvingAffidavitAvailable: false },
};

// Looks up the single approved rule for (state, document type) — RLS
// ("authenticated users can read approved rules") already scopes reads to
// status = 'approved', and /admin/legal-rules' approve action retires any
// prior approved rule for the same jurisdiction/document_type first, so at
// most one row should ever match. Falls back to DEFAULT_RULES when nothing
// has been reviewed for that state yet.
export async function getDocumentTypeRule(
  supabase: SupabaseClient,
  stateCode: string,
  documentType: string
): Promise<DocumentTypeRule> {
  const fallback = DEFAULT_RULES[documentType] ?? {
    witnessCount: 0,
    notarizationRequired: false,
    selfProvingAffidavitAvailable: false,
  };

  const { data: jurisdiction } = await supabase
    .from("jurisdictions")
    .select("id")
    .eq("state_code", stateCode)
    .maybeSingle();
  if (!jurisdiction) return fallback;

  const { data: rule } = await supabase
    .from("document_type_rules")
    .select("witness_count, notarization_required, self_proving_affidavit_available")
    .eq("jurisdiction_id", jurisdiction.id)
    .eq("document_type", documentType)
    .eq("status", "approved")
    .maybeSingle();
  if (!rule) return fallback;

  return {
    witnessCount: rule.witness_count ?? fallback.witnessCount,
    notarizationRequired: rule.notarization_required ?? fallback.notarizationRequired,
    selfProvingAffidavitAvailable:
      rule.self_proving_affidavit_available ?? fallback.selfProvingAffidavitAvailable,
  };
}
