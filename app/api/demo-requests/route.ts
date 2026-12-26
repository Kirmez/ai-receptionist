import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { CONTACT_EMAIL } from "@/constants/landing";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { safeError } from "@/lib/logSafe";

export const runtime = "nodejs";

const CONTACT_METHODS = { email: "Email", phone: "Teléfono", whatsapp: "WhatsApp" } as const;

const DemoRequestSchema = z.object({
  name: z.string().trim().min(1).max(200),
  clinic: z.string().trim().min(1).max(200),
  email: z.string().trim().max(200).email(),
  phone: z.string().trim().max(40).optional(),
  objective: z.string().trim().max(2000).optional(),
  contactMethod: z.enum(["email", "phone", "whatsapp"]),
}).refine((data) => data.contactMethod === "email" || data.phone, {
  path: ["phone"],
  message: "Phone is required for this contact method",
});

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: NextRequest) {
  try {
    const rl = await checkRateLimit(`demo-request:${getClientIp(req)}`, 5, 60);
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const parsed = DemoRequestSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid demo request", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { name, clinic, email, phone, objective, contactMethod } =
      parsed.data;

    const html = `
      <h2>Nueva solicitud de demo</h2>
      <ul>
        <li><strong>Nombre:</strong> ${escapeHtml(name)}</li>
        <li><strong>Clínica:</strong> ${escapeHtml(clinic)}</li>
        <li><strong>Email:</strong> ${escapeHtml(email)}</li>
        <li><strong>Teléfono:</strong> ${escapeHtml(phone || "-")}</li>
        <li><strong>Qué quiere mejorar:</strong> ${escapeHtml(objective || "-")}</li>
        <li><strong>Método de contacto preferido:</strong> ${CONTACT_METHODS[contactMethod]}</li>
      </ul>
    `;

    const result = await sendEmail(
      CONTACT_EMAIL,
      `Solicitud de demo — ${clinic}`,
      html,
    );

    if (!result.ok && !result.skipped) {
      return NextResponse.json(
        { error: result.error || "Could not send demo request" },
        { status: 500 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Demo request API error:", safeError(error));
    return NextResponse.json(
      { error: "Could not process demo request" },
      { status: 500 },
    );
  }
}
