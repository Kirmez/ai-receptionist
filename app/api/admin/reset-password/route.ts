import { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { z } from "zod";
import { safeError } from "@/lib/logSafe";

const ResetPasswordSchema = z.object({
  password: z.string().min(8).max(200),
});

/**
 * Sets a new password for the session established by
 * /api/admin/reset-password/exchange. Requires that recovery session
 * (not a plain logged-in session check) — there is no "current password"
 * step here by design, the emailed link itself is the proof of identity.
 * Signs the session out afterwards so the admin has to log back in with
 * the new password rather than silently staying signed in on the
 * short-lived recovery session.
 */
export async function POST(req: NextRequest) {
  const parsed = ResetPasswordSchema.safeParse(
    await req.json().catch(() => null),
  );

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters." },
      { status: 400 },
    );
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
        sameSite: "lax",
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "This reset link has expired. Please request a new one." },
      { status: 401 },
    );
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (updateError) {
    console.error("[reset-password] updateUser error:", safeError(updateError));
    return NextResponse.json(
      { error: "Could not update password. Please request a new reset link." },
      { status: 400 },
    );
  }

  // Clears the recovery session cookie (setAll below is called again with
  // the signed-out state, overwriting whatever cookiesToApply held before).
  await supabase.auth.signOut();

  const res = NextResponse.json({ success: true });

  cookiesToApply.forEach(({ name, value, options }) => {
    res.cookies.set(name, value, options);
  });

  return res;
}
