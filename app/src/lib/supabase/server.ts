import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Server-side Supabase client for Server Components, Server Actions, and
// Route Handlers. Create a new one per request — never share across requests
// (see @supabase/ssr createServerClient docs).
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          // Called on token refresh / auth state change. Will throw if invoked
          // from a Server Component after the response has started streaming —
          // that's expected when middleware.ts is already handling refresh.
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignore — middleware.ts refreshes the session on every request.
          }
        },
      },
    }
  );
}

// Service-role client for trusted server-only operations that must bypass RLS:
// writing counsel-approved document_type_rules rows, Stripe webhook order
// updates, and PDF-generation writes to document_versions. Never import this
// into anything reachable from a Client Component.
export function createServiceRoleClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return [];
        },
        setAll() {
          // Service-role client is not tied to a user session; no cookies to set.
        },
      },
    }
  );
}
