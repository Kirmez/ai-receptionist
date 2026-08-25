import type { NextRequest } from "next/server";

/**
 * Absolute origin to build redirects from — deliberately NOT
 * `new URL(path, req.url).origin`. req.url reflects whatever Host/
 * X-Forwarded-* headers happen to reach the Node process, which behind
 * Render's proxy layer isn't always the public-facing origin (observed
 * intermittently resolving to an internal address). A redirect built on
 * that lands the browser on an unreachable host ("site can't be reached")
 * — the Location header's target is only valid from inside Render's own
 * network, not from the user's actual browser, which is what's rendering
 * the redirect.
 *
 * INSTAGRAM_REDIRECT_URI is already a trusted, explicitly-configured
 * absolute URL for this exact deployment, so derive the origin from that
 * instead of trusting the request. Falls back to req.url's origin only if
 * the env var is missing/malformed — better than throwing, though that
 * path can carry the same proxy-host risk this function exists to avoid.
 *
 * In local dev there is no Render proxy in front of the process, so
 * req.url's origin (http://localhost:3000) is accurate and is exactly
 * what you want redirects to point at — forcing the production origin
 * here would make things like the password-reset email link unusable
 * against a local server. `next dev` always sets NODE_ENV=development,
 * so this only ever takes the production branch in an actual deployment.
 */
export function getSiteOrigin(req: NextRequest): string {
  if (process.env.NODE_ENV !== "production") {
    return new URL(req.url).origin;
  }

  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;

  if (redirectUri) {
    try {
      return new URL(redirectUri).origin;
    } catch {
      // fall through to the req-based fallback below
    }
  }

  return new URL(req.url).origin;
}
