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

// Service-role client — needed here because partner_credits has no
// partner-writable RLS policy (0018_channel_partners.sql: inviting a
// customer moves a credit 'available' -> 'invited', a privileged action).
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
