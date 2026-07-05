/**
 * Shared secret guard for scheduled (cron) endpoints.
 *
 * Vercel Cron sends `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is
 * set in the project. We also accept `?key=<CRON_SECRET>` for manual runs and
 * providers that can't set headers. If CRON_SECRET is unset we refuse to run,
 * so an unconfigured deployment can't be triggered anonymously.
 */
export function isAuthorizedCron(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const auth = req.headers.get("authorization");
  if (auth === `Bearer ${secret}`) return true;

  try {
    const url = new URL(req.url);
    if (url.searchParams.get("key") === secret) return true;
  } catch {
    // ignore malformed URL
  }
  return false;
}
