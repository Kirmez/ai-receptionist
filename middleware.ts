import { NextRequest, NextResponse } from "next/server";
import { verifyAdminSessionToken } from "@/lib/adminSession";

/**
 * Protects the /admin dashboard at the edge: any request to /admin/* without
 * a valid signed session cookie is redirected to the login page. This is a
 * defense-in-depth layer on top of the per-page/per-API requireAdmin() checks.
 *
 * The login page itself is excluded so users can reach it.
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const token = req.cookies.get("admin_auth")?.value;

  if (!(await verifyAdminSessionToken(token))) {
    const loginUrl = new URL("/admin/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
