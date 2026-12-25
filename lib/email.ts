/**
 * Minimal email sender via Resend (https://resend.com). Degrades gracefully:
 * if RESEND_API_KEY / EMAIL_FROM are unset it logs and returns skipped, so
 * weekly reports still run and can fall back to WhatsApp.
 */
type EmailResult = { ok: boolean; skipped?: boolean; error?: string };

export async function sendEmail(
  to: string,
  subject: string,
  html: string,
): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    console.warn("[email] RESEND_API_KEY or EMAIL_FROM is not configured; email skipped");
    return { ok: false, skipped: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to, subject, html }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, error: data?.message || `Email failed (${res.status})` };
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Email error" };
  }
}
