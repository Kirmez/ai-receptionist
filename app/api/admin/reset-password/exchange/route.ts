import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { getSiteOrigin } from "@/lib/siteOrigin";

/**
 * Landing target for the link in Supabase's password-recovery email
 * (configured as `redirectTo` in app/api/admin/forgot-password/route.ts).
 * Supabase appends a one-time `code`; exchanging it here mints a real
 * (short-lived) session and writes it as an httpOnly cookie — the same
 * cookie-application pattern as app/api/admin/login/route.ts — before
 * handing off to the /admin/reset-password page, which needs that session
 * to call supabase.auth.updateUser().
 */
export async function GET(req: NextRequest) {
  const origin = getSiteOrigin(req);
  const code = req.nextUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(
      new URL("/admin/forgot-password?error=invalid_link", origin),
    );
  }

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

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  const res = NextResponse.redirect(
    new URL(
      error ? "/admin/forgot-password?error=invalid_link" : "/admin/reset-password",
      origin,
    ),
  );

  cookiesToApply.forEach(({ name, value, options }) => {
    res.cookies.set(name, value, options);
  });

  return res;
}
