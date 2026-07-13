// Shared between app/api/instagram/connect and app/api/instagram/callback.
// Kept out of the route files themselves since Next.js route modules should
// only export recognized HTTP method handlers and route config.
export const INSTAGRAM_OAUTH_STATE_COOKIE = "ig_oauth_state";
