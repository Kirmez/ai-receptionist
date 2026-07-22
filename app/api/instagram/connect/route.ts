import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import {
  INSTAGRAM_OAUTH_STATE_COOKIE,
  getSiteOrigin,
} from "@/lib/instagramOAuthState";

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
    return NextResponse.redirect(new URL("/admin/login", getSiteOrigin(req)));
  }

  // The Instagram OAuth connect flow authenticates as the separate
  // "Ai Receptionist-IG" Instagram app (App ID 2126549121616681), not the
  // main app META_APP_ID/META_APP_SECRET belong to — using the main app's
  // id here would pair it with the Instagram app's authorize screen/secret,
  // which is exactly the kind of mismatch that broke the token exchange.
  const instagramAppId = process.env.INSTAGRAM_APP_ID;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;

  if (!instagramAppId || !redirectUri) {
    console.error(
      "Instagram OAuth misconfigured: missing INSTAGRAM_APP_ID or INSTAGRAM_REDIRECT_URI",
    );
    return NextResponse.redirect(
      new URL("/admin/settings?instagram_error=config", getSiteOrigin(req)),
    );
  }

  const state = randomBytes(24).toString("hex");

  // TEMPORARY diagnostic logging — remove once the redirect_uri mismatch is
  // resolved. Prints the exact literal string sent to Instagram's authorize
  // endpoint, to compare byte-for-byte against what the callback's token
  // exchange sends (see app/api/instagram/callback/route.ts).
  console.log("[instagram oauth] authorize redirect_uri:", JSON.stringify(redirectUri));

  const authorizeUrl = new URL("https://www.instagram.com/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", instagramAppId);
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
