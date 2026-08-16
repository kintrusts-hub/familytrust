"use server";

import { revalidatePath } from "next/cache";
import { requireAdminOrAttorney } from "@/lib/dal";
import { validateSourceUrl } from "@/lib/urlValidation";

export type NotesActionState = { success: boolean; error?: string } | null;

// One link per line: "https://example.com | Label text" (label optional,
// falls back to the URL itself).
function parseLinks(raw: string): { url: string; label: string }[] {
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [url, ...rest] = line.split("|").map((part) => part.trim());
      return { url, label: rest.join("|").trim() || url };
    });
}

// Reference notes, not generation rules — edited in place (upsert on the
// jurisdiction_id+document_type unique constraint) rather than draft/approve
// like document_type_rules, since nothing here feeds document generation.
// Every link is still fetch-validated on save (lib/urlValidation.ts), same
// as a rule's source URL, so a broken/hallucinated link can't get saved.
export async function saveResearchNotes(
  _prevState: NotesActionState,
  formData: FormData
): Promise<NotesActionState> {
  const { user, supabase } = await requireAdminOrAttorney();
  const stateCode = String(formData.get("state_code") || "").toUpperCase();
  const documentType = String(formData.get("document_type") || "");
  const notes = String(formData.get("notes") || "").trim();
  const linksRaw = String(formData.get("links") || "");

  if (!stateCode || !documentType) {
    return { success: false, error: "Missing state or document type." };
  }

  const links = parseLinks(linksRaw);
  for (const link of links) {
    const validation = await validateSourceUrl(link.url);
    if (!validation.ok) {
      return {
        success: false,
        error: `Link "${link.url}" ${validation.detail} — fix or remove it before saving.`,
      };
    }
  }

  const { data: jurisdiction, error: jurisdictionError } = await supabase
    .from("jurisdictions")
    .select("id")
    .eq("state_code", stateCode)
    .single();
  if (jurisdictionError || !jurisdiction) {
    return { success: false, error: jurisdictionError?.message ?? "Unknown state." };
  }

  const { error } = await supabase.from("state_research_notes").upsert(
    {
      jurisdiction_id: jurisdiction.id,
      document_type: documentType,
      notes,
      links,
      updated_by: user.email ?? user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "jurisdiction_id,document_type" }
  );
  if (error) return { success: false, error: error.message };

  revalidatePath("/admin", "layout");
  return { success: true };
}
