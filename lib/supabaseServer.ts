import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
}

if (!anonKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY");
}

/**
 * Supabase client bound to the current request's cookies, for use in Server
 * Components and Route Handlers. Uses the anon key — auth/session state
 * only, never bypasses RLS (unlike lib/supabaseAdmin.ts).
 */
export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl!, anonKey!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component render — middleware refreshes
          // the session instead, so this is safe to ignore.
        }
      },
    },
    // Must match middleware.ts and app/api/admin/login|logout/route.ts
    // exactly — this is also where the session-refresh path (triggered by
    // getUser() minting a new access token from the refresh token) writes
    // the renewed cookie, so if this drifted from the others the cookie
    // would silently lose httpOnly the next time it's refreshed.
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
  });
}
