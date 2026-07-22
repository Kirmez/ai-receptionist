import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { z } from "zod";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";

const LoginSchema = z.object({
  email: z.string().trim().min(1).max(320),
  password: z.string().min(1).max(200),
});

// Deliberately generic and identical for every failure reason (wrong
// password, unknown email, malformed input) — Supabase's own auth API
// already returns the same "Invalid login credentials" for both wrong
// password and a nonexistent email (confirmed directly against the live
// project), so this only needs to preserve that, not undo it.
const GENERIC_ERROR = "Invalid credentials";

/**
 * Admin sign-in, moved server-side specifically so the resulting session
 * cookies can be set httpOnly (a client component calling
 * supabase.auth.signInWithPassword() directly can only ever write cookies
 * via document.cookie, which the browser flatly refuses to mark
 * httpOnly — there is no client-side way to get that flag at all) and so
 * failed attempts can be rate-limited before ever reaching Supabase's own
 * auth endpoint.
 */
export async function POST(req: NextRequest) {
  const rl = await checkRateLimit(
    `admin-login:${getClientIp(req)}`,
    5,
    15 * 60,
  );
  if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

  const parsed = LoginSchema.safeParse(await req.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: GENERIC_ERROR }, { status: 400 });
  }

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
        // 'lax', not 'strict': the Instagram OAuth callback redirects the
        // admin's browser back to /admin/settings from instagram.com —
        // a top-level cross-site GET navigation. A 'strict' cookie would
        // be withheld on that redirect, making an already-logged-in admin
        // look logged out right after connecting Instagram. 'lax' still
        // blocks the cases that matter (no cookie on cross-site XHR/fetch,
        // form POSTs, images, iframes).
        sameSite: "lax",
      },
    },
  );

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  const res = error
    ? NextResponse.json({ error: GENERIC_ERROR }, { status: 401 })
    : NextResponse.json({ success: true });

  cookiesToApply.forEach(({ name, value, options }) => {
    res.cookies.set(name, value, options);
  });

  return res;
}
