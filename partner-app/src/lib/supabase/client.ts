import { createBrowserClient } from "@supabase/ssr";

// Browser-side Supabase client for Client Components. Not currently used by
// any page here (every form in this app submits through a Server Action),
// kept for parity with ../app/src/lib/supabase/client.ts in case a future
// page needs client-side auth state (e.g. a live session listener).
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
