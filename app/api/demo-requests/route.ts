import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { CONTACT_EMAIL } from "@/constants/landing";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { safeError } from "@/lib/logSafe";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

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

    // Saved before emailing, so no request is lost if the email fails.
    const { data: saved, error: saveError } = await supabaseAdmin
      .from("demo_requests")
      .insert({
        name,
        clinic,
        email,
        phone: phone || null,
        contact_method: contactMethod,
        objective: objective || null,
      })
      .select("id")
      .single();

    if (saveError || !saved) {
      console.error("[demo request] could not save to the database:", safeError(saveError));
    }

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

    if (result.ok && saved) {
      const { error: updateError } = await supabaseAdmin
        .from("demo_requests")
        .update({ email_sent: true })
        .eq("id", saved.id);
      if (updateError) {
        console.error("[demo request] could not mark as emailed:", safeError(updateError));
      }
    }

    if (!result.ok) {
      const reason = result.skipped
        ? "RESEND_API_KEY or EMAIL_FROM is not configured"
        : safeError(result.error);
      console.error(
        `[demo request] EMAIL NOT SENT, ${saved ? `saved as demo_requests ${saved.id}` : "AND NOT SAVED"}:`,
        reason,
      );
    }

    // Neither saved nor emailed: the visitor must know it didn't arrive.
    if (!result.ok && !saved) {
      return NextResponse.json({ error: "Could not send demo request" }, { status: 500 });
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
