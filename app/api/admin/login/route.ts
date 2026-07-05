import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";
import {
  ADMIN_SESSION_MAX_AGE,
  createAdminSessionToken,
} from "@/lib/adminSession";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";

/**
 * Constant-time password check.
 * Supports either a plaintext ADMIN_PASSWORD or a hashed ADMIN_PASSWORD_HASH
 * (sha256 hex of the password). Prefer the hash in production so the raw
 * password never sits in your env/secret manager in clear text.
 */
function passwordMatches(candidate: string): boolean {
  const hashEnv = process.env.ADMIN_PASSWORD_HASH;
  const plainEnv = process.env.ADMIN_PASSWORD;

  const candidateHash = createHash("sha256").update(candidate).digest();

  let expectedHash: Buffer | null = null;
  if (hashEnv) {
    expectedHash = Buffer.from(hashEnv, "hex");
  } else if (plainEnv) {
    expectedHash = createHash("sha256").update(plainEnv).digest();
  }

  if (!expectedHash || expectedHash.length !== candidateHash.length) {
    return false;
  }
  return timingSafeEqual(candidateHash, expectedHash);
}

export async function POST(req: NextRequest) {
  // Brute-force protection: 10 attempts per IP per 15 minutes.
  const ip = getClientIp(req);
  const rl = checkRateLimit(`admin-login:${ip}`, 10, 15 * 60);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many login attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  if (!process.env.ADMIN_PASSWORD && !process.env.ADMIN_PASSWORD_HASH) {
    return NextResponse.json(
      { error: "Admin password is not configured" },
      { status: 500 },
    );
  }

  let password = "";
  try {
    const body = await req.json();
    password = String(body?.password || "");
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!passwordMatches(password)) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set("admin_auth", await createAdminSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_MAX_AGE,
  });
  return response;
}
