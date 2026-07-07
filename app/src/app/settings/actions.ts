"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";

export type ActionState = { success: boolean } | null;

// Only writes first_name/last_name — the profiles table's column-level
// GRANT (see supabase/migrations/0009_profile_names.sql) would reject an
// attempt to write any other column (like role) from this connection
// regardless of what gets passed here, but keeping the update narrow here
// too avoids relying on that as the only guardrail.
export async function saveProfile(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const firstName = String(formData.get("first_name") || "").trim();
  const lastName = String(formData.get("last_name") || "").trim();

  const { error } = await supabase
    .from("profiles")
    .update({ first_name: firstName || null, last_name: lastName || null })
    .eq("id", user.id);
  if (error) throw new Error(error.message);

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { success: true };
}
