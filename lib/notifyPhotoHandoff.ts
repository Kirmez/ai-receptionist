import { sendEmail } from "@/lib/email";

/**
 * Tells the business a customer's photo is waiting for a human. Uses the
 * same Resend email channel and recipient (businesses.email) as the
 * weekly report. Best-effort: never throws, so a mail problem can't break
 * the webhook.
 */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Public origin for links in emails. The webhook has no browser request
 * to derive it from, so reuse the deployment's configured absolute URL
 * (same source lib/siteOrigin.ts trusts in production). */
function dashboardOrigin(): string | null {
  const configured =
    process.env.NEXT_PUBLIC_SITE_URL || process.env.INSTAGRAM_REDIRECT_URI;
  if (!configured) return null;
  try {
    return new URL(configured).origin;
  } catch {
    return null;
  }
}

export async function notifyPhotoHandoff(params: {
  business: { name: string; email: string | null };
  conversationId: string;
  channel: string;
  customerLabel: string;
}): Promise<void> {
  try {
    if (!params.business.email) {
      console.warn(
        "[photo handoff] business has no email; skipped team notification",
        { conversationId: params.conversationId },
      );
      return;
    }

    const origin = dashboardOrigin();
    const link = origin
      ? `${origin}/admin/conversations/${params.conversationId}`
      : null;

    const channelLabel =
      params.channel === "whatsapp" ? "WhatsApp" : params.channel === "instagram" ? "Instagram" : params.channel;

    const html = `
      <p>📷 A customer sent a photo on ${escapeHtml(channelLabel)} and is waiting for a reply from your team.</p>
      <p><strong>Customer:</strong> ${escapeHtml(params.customerLabel)}</p>
      <p>The AI assistant has paused this conversation so a team member can review the photo and reply.</p>
      ${link ? `<p><a href="${escapeHtml(link)}">Open the conversation</a></p>` : ""}
    `;

    const result = await sendEmail(
      params.business.email,
      `📷 Photo pending review — ${params.business.name}`,
      html,
    );

    if (!result.ok && !result.skipped) {
      console.error("[photo handoff] notification email failed:", result.error);
    }
  } catch (error) {
    console.error("[photo handoff] notification error:", error);
  }
}
