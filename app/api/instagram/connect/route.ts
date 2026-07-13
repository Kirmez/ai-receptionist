import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { INSTAGRAM_OAUTH_STATE_COOKIE } from "@/lib/instagramOAuthState";

/**
 * Starts the self-serve Instagram connect flow: stamps a random state value
 * into a short-lived httpOnly cookie (checked by the callback route to guard
 * against CSRF), then redirects the admin to Instagram's OAuth authorize
 * screen. The "Connect Instagram" button links here rather than directly to
 * Instagram so the state cookie can be set on a same-origin response.
 */
export async function GET(req: NextRequest) {
  const business = await getCurrentBusiness();

  if (!business) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }

  const appId = process.env.META_APP_ID;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;

  if (!appId || !redirectUri) {
    console.error(
      "Instagram OAuth misconfigured: missing META_APP_ID or INSTAGRAM_REDIRECT_URI",
    );
    return NextResponse.redirect(
      new URL("/admin/settings?instagram_error=config", req.url),
    );
  }

  const state = randomBytes(24).toString("hex");

  const authorizeUrl = new URL("https://www.instagram.com/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", appId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set(
    "scope",
    "instagram_business_basic,instagram_business_manage_messages",
  );
  authorizeUrl.searchParams.set("state", state);

  const res = NextResponse.redirect(authorizeUrl);
  res.cookies.set(INSTAGRAM_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 600,
    path: "/",
  });

  return res;
}
