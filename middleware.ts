import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Protects the /admin dashboard at the edge: any request to /admin/* without
 * a valid Supabase session is redirected to the login page. This is a
 * defense-in-depth layer on top of the per-page/per-API getCurrentBusiness()
 * checks, and also refreshes the session cookie on each request.
 *
 * The login page itself is excluded so users can reach it, along with the
 * forgot-password request page — reaching either one is exactly what a
 * logged-out admin needs to do. /admin/reset-password is deliberately NOT
 * excluded: it's only ever reached with a valid (recovery or normal)
 * session already attached, and anyone without one should be bounced to
 * login like any other /admin page.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin/login" || pathname === "/admin/forgot-password") {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request: req });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value));
          response = NextResponse.next({ request: req });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
      // Must match lib/supabaseServer.ts and app/api/admin/login|logout —
      // this middleware is what actually refreshes the session cookie on
      // most requests (getUser() mints a new access token from the
      // refresh token here), so a mismatch would quietly re-write the
      // cookie without httpOnly on the very next page load.
      cookieOptions: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/admin/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
