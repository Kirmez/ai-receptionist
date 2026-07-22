import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

/**
 * Moved server-side alongside app/api/admin/login/route.ts for the same
 * reason: once the session cookie is httpOnly, client-side
 * document.cookie writes can no longer clear it at all (browsers refuse
 * to let script overwrite an httpOnly cookie of the same name) — clearing
 * it requires a real Set-Cookie from the server.
 */
export async function POST(req: NextRequest) {
  let cookiesToApply: {
    name: string;
    value: string;
    options: CookieOptions;
  }[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookies) {
          cookiesToApply = cookies;
        },
      },
      cookieOptions: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      },
    },
  );

  await supabase.auth.signOut();

  const res = NextResponse.json({ success: true });

  cookiesToApply.forEach(({ name, value, options }) => {
    res.cookies.set(name, value, options);
  });

  return res;
}
