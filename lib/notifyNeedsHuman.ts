import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { sendEmail } from "@/lib/email";
import type { NeedsHumanReason } from "@/lib/needsHuman";
import { redactText, safeError } from "@/lib/logSafe";

/**
 * Emails the business when a conversation becomes flagged "needs human".
 * Same channel and recipient (businesses.email via Resend) as the weekly
 * report. Best-effort: never throws, so a mail problem can't break the
 * webhook or chat reply.
 */

const REASON_TEXT: Record<NeedsHumanReason, string> = {
  photo: "📷 The customer sent a photo for your team to review.",
  takeover: "A team member took over this conversation.",
  customer_request: "🙋 The customer asked to talk to a person. The AI has paused this conversation.",
  ai_unsure: "❓ The AI couldn't answer a question from your business information. It is still replying, but please check.",
  complaint: "⚠️ The customer seems upset or is complaining. The AI is still replying, but please check.",
};

const REASON_SUBJECT: Record<NeedsHumanReason, string> = {
  photo: "Photo to review",
  takeover: "Conversation taken over",
  customer_request: "Customer wants a person",
  ai_unsure: "AI needs help",
  complaint: "Customer complaint",
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Public origin for links in emails. Webhooks have no browser request to
 * derive it from, so use the deployment's configured absolute URL (the
 * same source lib/siteOrigin.ts trusts in production). */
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

function channelLabel(channel: string | null): string {
  if (channel === "whatsapp") return "WhatsApp";
  if (channel === "instagram") return "Instagram";
  if (channel === "website") return "website chat";
  return channel || "chat";
}

export async function notifyNeedsHuman(params: {
  businessId: string;
  conversationId: string;
  reason: NeedsHumanReason;
  channel: string | null;
  visitorId: string | null;
}): Promise<void> {
  try {
    const { data: business } = await supabaseAdmin
      .from("businesses")
      .select("name, email")
      .eq("id", params.businessId)
      .maybeSingle();

    if (!business?.email) {
      console.warn("[needs human] business has no email; skipped notification", {
        conversationId: params.conversationId,
      });
      return;
    }

    const origin = dashboardOrigin();
    const link = origin
      ? `${origin}/admin/conversations/${params.conversationId}`
      : null;

    const customer =
      params.channel === "whatsapp" && params.visitorId
        ? `+${params.visitorId.replace(/^\+/, "")}`
        : params.channel === "instagram" && params.visitorId
          ? `Instagram user ${params.visitorId}`
          : "Website visitor";

    const html = `
      <p><strong>🔴 A ${escapeHtml(channelLabel(params.channel))} conversation needs a person.</strong></p>
      <p>${escapeHtml(REASON_TEXT[params.reason])}</p>
      <p><strong>Customer:</strong> ${escapeHtml(customer)}</p>
      ${link ? `<p><a href="${escapeHtml(link)}">Open the conversation</a></p>` : ""}
    `;

    const result = await sendEmail(
      business.email,
      `🔴 ${REASON_SUBJECT[params.reason]} — ${business.name}`,
      html,
    );

    if (!result.ok && !result.skipped) {
      console.error("[needs human] notification email failed:", redactText(result.error ?? ""));
    }
  } catch (error) {
    console.error("[needs human] notification error:", safeError(error));
  }
}
