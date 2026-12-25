import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { z } from "zod";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { getSiteOrigin } from "@/lib/siteOrigin";
import { safeError } from "@/lib/logSafe";

const ForgotPasswordSchema = z.object({
  email: z.string().trim().min(1).max(320),
});

// Always the same response, whether or not the email is registered — a
// route that answers differently for known vs unknown emails is a classic
// account-enumeration leak. Mirrors the GENERIC_ERROR approach already
// used in app/api/admin/login/route.ts.
const GENERIC_RESPONSE = {
  message: "If that email has an account, we've sent a password reset link.",
};

/**
 * Kicks off Supabase's own password-recovery email (magic-link style):
 * Supabase mails a link that lands on
 * /api/admin/reset-password/exchange, which exchanges it for a real
 * session before handing off to the /admin/reset-password form. No token
 * or email content is handled by this app — Supabase Auth owns that.
 */
export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(
    `forgot-password:${getClientIp(req)}`,
    5,
    15 * 60,
  );
  if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

  const parsed = ForgotPasswordSchema.safeParse(
    await req.json().catch(() => null),
  );

  if (!parsed.success) {
    return NextResponse.json(GENERIC_RESPONSE);
  }

  // Must be the cookie-bound SSR client, not a stateless createClient() —
  // resetPasswordForEmail() generates a PKCE code_verifier that has to be
  // persisted to THIS browser (as a cookie) so that
  // /api/admin/reset-password/exchange can later match it against the
  // `code` in the emailed link. A stateless client has nowhere to put that
  // verifier, so the exchange step would fail with "invalid or expired"
  // every single time, regardless of how fast the link is clicked.
  let cookiesToApply: {
    name: string;
    value: string;
    options: CookieOptions;
  }[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookies) {
          cookiesToApply = cookies;
        },
      },
      cookieOptions: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      },
    },
  );

  const redirectTo = `${getSiteOrigin(req)}/api/admin/reset-password/exchange`;

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    { redirectTo },
  );

  // Log failures for diagnostics, but never let them change the response —
  // that would re-introduce the enumeration leak GENERIC_RESPONSE avoids.
  if (error) {
    console.error("[forgot-password] resetPasswordForEmail error:", safeError(error));
  }

  const res = NextResponse.json(GENERIC_RESPONSE);

  cookiesToApply.forEach(({ name, value, options }) => {
    res.cookies.set(name, value, options);
  });

  return res;
}
