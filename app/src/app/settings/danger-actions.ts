"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";

export type ActionState = { success: boolean } | null;

// Request-based deletion with a 30-day grace period (enforced by the
// scheduled purge in supabase/migrations/0010_account_deletion.sql), not an
// instant hard-delete — lets the user cancel an accidental or coerced
// request, and gives the retention exception (orders) time to apply.
export async function requestAccountDeletion(): Promise<ActionState> {
  const { user, supabase } = await verifySession();

  const { error } = await supabase
    .from("profiles")
    .update({ deletion_requested_at: new Date().toISOString() })
    .eq("id", user.id);
  if (error) throw new Error(error.message);

  revalidatePath("/settings");
  return { success: true };
}

export async function cancelAccountDeletion(): Promise<ActionState> {
  const { user, supabase } = await verifySession();

  const { error } = await supabase
    .from("profiles")
    .update({ deletion_requested_at: null })
    .eq("id", user.id);
  if (error) throw new Error(error.message);

  revalidatePath("/settings");
  return { success: true };
}
