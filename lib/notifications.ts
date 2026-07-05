/**
 * Outbound messaging via the WhatsApp Cloud API (Meta Graph).
 *
 * All senders DEGRADE GRACEFULLY: if the required env vars are missing they
 * log a warning and return { ok:false, skipped:true } instead of throwing, so
 * the app (and the automation crons) keep working in dev / before Meta is set
 * up. Wire real credentials in .env to go live.
 */

const GRAPH_VERSION = "v21.0";

type SendResult = {
  ok: boolean;
  skipped?: boolean;
  id?: string;
  error?: string;
};

function config() {
  return {
    token: process.env.WHATSAPP_ACCESS_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
  };
}

/** Send a plain WhatsApp text message to a phone number in E.164 (no '+'). */
export async function sendWhatsAppText(
  to: string,
  body: string,
): Promise<SendResult> {
  const { token, phoneNumberId } = config();

  if (!token || !phoneNumberId) {
    console.warn(
      `[notifications] WhatsApp not configured; skipped message to ${to}: ${body.slice(0, 80)}`,
    );
    return { ok: false, skipped: true };
  }

  const recipient = to.replace(/^\+/, "").replace(/\D/g, "");

  try {
    const res = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipient,
          type: "text",
          text: { preview_url: false, body },
        }),
      },
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const error =
        data?.error?.message || `WhatsApp send failed (${res.status})`;
      console.error("[notifications] WhatsApp error:", error);
      return { ok: false, error };
    }

    return { ok: true, id: data?.messages?.[0]?.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Send error";
    console.error("[notifications] WhatsApp exception:", message);
    return { ok: false, error: message };
  }
}
