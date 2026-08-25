// Shared across the Instagram OAuth/compliance routes (connect, callback,
// data-deletion). Kept out of the route files themselves since Next.js
// route modules should only export recognized HTTP method handlers and
// route config.
export const INSTAGRAM_OAUTH_STATE_COOKIE = "ig_oauth_state";

// getSiteOrigin lives in lib/siteOrigin.ts (also used by the admin
// password-reset routes) — re-exported here so existing imports from this
// module keep working.
export { getSiteOrigin } from "@/lib/siteOrigin";
