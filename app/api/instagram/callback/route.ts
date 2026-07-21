import { NextRequest, NextResponse } from "next/server";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { encryptSecret } from "@/lib/crypto";
import { INSTAGRAM_OAUTH_STATE_COOKIE } from "@/lib/instagramOAuthState";

function redirectToSettings(
  req: NextRequest,
  params: Record<string, string>,
) {
  const url = new URL("/admin/settings", req.url);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const res = NextResponse.redirect(url);
  res.cookies.delete(INSTAGRAM_OAUTH_STATE_COOKIE);

  return res;
}

/**
 * Instagram redirects the admin's browser here after they approve (or deny)
 * access on Instagram's authorize screen. Exchanges the code for a
 * long-lived access token, fetches the connected profile, and saves both to
 * the business row resolved from the admin's own session — never from a
 * client-supplied business id.
 */
export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");

  // TEMPORARY diagnostic logging — remove once the redirect_uri mismatch is
  // resolved. Logs both the raw, untouched query string Instagram sent
  // (req.nextUrl.search) and the decoded `code` value Next.js's
  // searchParams.get() produced from it — if these imply different
  // encodings (e.g. the raw string has %2F but the decoded value looks
  // already-decoded twice, or vice versa), that's a double
  // encode/decode bug, not a real redirect_uri problem.
  console.log("[instagram oauth] raw query string:", req.nextUrl.search);
  console.log("[instagram oauth] decoded code param:", JSON.stringify(code));

  if (oauthError) {
    return redirectToSettings(req, { instagram_error: "denied" });
  }

  const business = await getCurrentBusiness();

  if (!business) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }

  const expectedState = req.cookies.get(INSTAGRAM_OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return redirectToSettings(req, { instagram_error: "invalid_state" });
  }

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;

  if (!appId || !appSecret || !redirectUri) {
    console.error(
      "Instagram OAuth misconfigured: missing META_APP_ID, META_APP_SECRET, or INSTAGRAM_REDIRECT_URI",
    );
    return redirectToSettings(req, { instagram_error: "config" });
  }

  try {
    // TEMPORARY diagnostic logging — remove once the redirect_uri mismatch
    // is resolved. Prints the exact literal string sent to the token
    // exchange, to compare byte-for-byte against the authorize step's log
    // (see app/api/instagram/connect/route.ts) and confirm both read
    // process.env.INSTAGRAM_REDIRECT_URI the same way rather than one of
    // them being derived some other way (e.g. from a request header).
    console.log(
      "[instagram oauth] token exchange redirect_uri:",
      JSON.stringify(redirectUri),
    );

    // Step 1: authorization code -> short-lived access token.
    const shortLivedForm = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      code,
    });

    // Never log the full form: it contains client_secret. Redact it before
    // printing, but keep code/redirect_uri visible verbatim since those are
    // what we're actually diagnosing here.
    const redactedForm = new URLSearchParams(shortLivedForm);
    redactedForm.set("client_secret", "[redacted]");
    console.log(
      "[instagram oauth] token exchange form body:",
      redactedForm.toString(),
    );

    const shortLivedRes = await fetch(
      "https://api.instagram.com/oauth/access_token",
      { method: "POST", body: shortLivedForm },
    );
    const shortLivedData = await shortLivedRes.json();

    if (!shortLivedRes.ok || !shortLivedData.access_token) {
      console.error(
        "Instagram short-lived token exchange failed:",
        shortLivedData,
      );
      return redirectToSettings(req, { instagram_error: "token_exchange" });
    }

    // Step 2: short-lived token -> long-lived token (~60 days).
    const longLivedUrl = new URL("https://graph.instagram.com/access_token");
    longLivedUrl.searchParams.set("grant_type", "ig_exchange_token");
    longLivedUrl.searchParams.set("client_secret", appSecret);
    longLivedUrl.searchParams.set(
      "access_token",
      shortLivedData.access_token,
    );

    const longLivedRes = await fetch(longLivedUrl);
    const longLivedData = await longLivedRes.json();

    if (!longLivedRes.ok || !longLivedData.access_token) {
      console.error(
        "Instagram long-lived token exchange failed:",
        longLivedData,
      );
      return redirectToSettings(req, { instagram_error: "token_exchange" });
    }

    const accessToken: string = longLivedData.access_token;
    const expiresInSeconds: number | undefined = longLivedData.expires_in;

    // Step 3: fetch the connected profile (id + username).
    const profileUrl = new URL("https://graph.instagram.com/me");
    profileUrl.searchParams.set("fields", "id,username");
    profileUrl.searchParams.set("access_token", accessToken);

    const profileRes = await fetch(profileUrl);
    const profileData = await profileRes.json();

    if (!profileRes.ok || !profileData.id) {
      console.error("Instagram profile fetch failed:", profileData);
      return redirectToSettings(req, { instagram_error: "profile_fetch" });
    }

    const expiresAt = expiresInSeconds
      ? new Date(Date.now() + expiresInSeconds * 1000).toISOString()
      : null;

    const { error } = await supabaseAdmin
      .from("businesses")
      .update({
        instagram_account_id: profileData.id,
        instagram_username: profileData.username ?? null,
        instagram_access_token: encryptSecret(accessToken),
        instagram_token_expires_at: expiresAt,
      })
      .eq("id", business.businessId);

    if (error) {
      console.error("Failed to save Instagram connection:", error);
      return redirectToSettings(req, { instagram_error: "save_failed" });
    }

    return redirectToSettings(req, { instagram_connected: "1" });
  } catch (error) {
    console.error("Instagram OAuth callback error:", error);
    return redirectToSettings(req, { instagram_error: "unknown" });
  }
}
