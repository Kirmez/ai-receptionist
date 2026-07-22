import type { NextRequest } from "next/server";

// Shared across the Instagram OAuth/compliance routes (connect, callback,
// data-deletion). Kept out of the route files themselves since Next.js
// route modules should only export recognized HTTP method handlers and
// route config.
export const INSTAGRAM_OAUTH_STATE_COOKIE = "ig_oauth_state";

/**
 * Absolute origin to build redirects (back to /admin/settings, /admin/login,
 * etc.) from — deliberately NOT `new URL(path, req.url).origin`. req.url
 * reflects whatever Host/X-Forwarded-* headers happen to reach the Node
 * process, which behind Render's proxy layer isn't always the public-facing
 * origin (observed intermittently resolving to an internal address). A
 * redirect built on that lands the browser on an unreachable host ("site
 * can't be reached") — the Location header's target is only valid from
 * inside Render's own network, not from the user's actual browser, which is
 * what's rendering the redirect.
 *
 * INSTAGRAM_REDIRECT_URI is already a trusted, explicitly-configured
 * absolute URL for this exact deployment (its correctness is the whole
 * subject of the earlier OAuth debugging), so derive the origin from that
 * instead of trusting the request. Falls back to req.url's origin only if
 * the env var is missing/malformed — better than throwing, though that
 * path can carry the same proxy-host risk this function exists to avoid.
 */
export function getSiteOrigin(req: NextRequest): string {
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
