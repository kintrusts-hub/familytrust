import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { US_STATES } from "@/lib/usStates";

export type BundleType = "wills_bundle" | "trusts_bundle";

// Which of RULESET_DOCUMENT_TYPES (lib/documentTypeLabels.ts) each bundle
// needs an attorney-approved rule for before a state can be offered in that
// bundle's wizard. hipaa_authorization is excluded from both — it has no
// per-state rule at all (federal law only, see generation/hipaa.ts), so
// requiring one would make every state permanently unavailable.
// certificate_of_trust and personal_property_assignment are excluded from
// the Trusts list for the same reason: trustBundle.ts doesn't call
// getDocumentTypeRule() for those two yet, so they can never have an
// approved row until that wiring exists.
const WILLS_BUNDLE_GATING_TYPES = ["last_will", "durable_poa", "healthcare_poa", "advance_directive"];
const TRUSTS_BUNDLE_GATING_TYPES = ["rlt", "pour_over_will", "durable_poa", "healthcare_poa", "advance_directive"];

type ApprovedRuleRow = { document_type: string; jurisdictions: { state_code: string } | null };

// A state is offered in a bundle's wizard only once every document type
// that bundle sells has an attorney-approved rule for it, mirroring the
// same status = 'approved' gate lib/legalRules.ts's getDocumentTypeRule()
// already enforces on generation itself. Computed from live data on every
// call rather than cached, so a newly approved state opens up immediately
// with no separate deploy.
export async function getAvailableStates(
  supabase: SupabaseClient,
  bundleType: BundleType
): Promise<{ code: string; name: string }[]> {
  const gatingTypes = bundleType === "wills_bundle" ? WILLS_BUNDLE_GATING_TYPES : TRUSTS_BUNDLE_GATING_TYPES;

  const { data } = await supabase
    .from("document_type_rules")
    .select("document_type, jurisdictions(state_code)")
    .eq("status", "approved")
    .in("document_type", gatingTypes);

  const rows = (data ?? []) as unknown as ApprovedRuleRow[];

  const approvedTypesByState = new Map<string, Set<string>>();
  for (const row of rows) {
    const code = row.jurisdictions?.state_code;
    if (!code) continue;
    const set = approvedTypesByState.get(code) ?? new Set<string>();
    set.add(row.document_type);
    approvedTypesByState.set(code, set);
  }

  const availableCodes = new Set(
    [...approvedTypesByState.entries()]
      .filter(([, types]) => gatingTypes.every((t) => types.has(t)))
      .map(([code]) => code)
  );

  return US_STATES.filter((s) => availableCodes.has(s.code));
}

// Server-side companion to getAvailableStates — actions must not trust a
// submitted state_of_execution just because the client's <select> was built
// from the same list, since a form POST can carry any value regardless of
// what options were rendered.
export async function isStateAvailable(
  supabase: SupabaseClient,
  bundleType: BundleType,
  stateCode: string
): Promise<boolean> {
  const available = await getAvailableStates(supabase, bundleType);
  return available.some((s) => s.code === stateCode);
}
