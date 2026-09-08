import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Server-side Supabase client for Server Components, Server Actions, and
// Route Handlers. Create a new one per request — never share across
// requests. Same pattern as ../app/src/lib/supabase/server.ts.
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
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignore — proxy.ts refreshes the session on every request.
          }
        },
      },
    }
  );
}

// Service-role client — needed for privileged operations RLS can't cover
// from a plain session-bound client (auth.admin.inviteUserByEmail for
// director/partner invites, cross-account reads for a director's own team).
// Never import into a Client Component.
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
