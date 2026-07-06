import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { normalizePhone } from "@/lib/normalizePhone";
import { resolveRequestedBusinessId } from "@/lib/getBusinessId";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";

export const runtime = "nodejs";

const LeadSchema = z.object({
  business_id: z.string().uuid().optional(),
  name: z.string().optional(),
  phone: z.string().min(1),
  email: z.string().email().optional().or(z.literal("")),
  service: z.string().optional(),
  preferred_date: z.string().optional(),
  message: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LeadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid lead data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const businessId = await resolveRequestedBusinessId(
      parsed.data.business_id,
    );

    const rl = await checkRateLimit(
      `leads:${businessId}:${getClientIp(req)}`,
      10,
      60,
    );
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const normalizedPhone = normalizePhone(parsed.data.phone);
    const { data: lead, error } = await supabaseAdmin
      .from("leads")
      .upsert(
        {
          business_id: businessId,
          name: parsed.data.name || null,
          phone: normalizedPhone,
          email: parsed.data.email || null,
          service: parsed.data.service || null,
          preferred_date: parsed.data.preferred_date || null,
          message: parsed.data.message || null,
          source: "website_chat",
        },

        {
          onConflict: "business_id,phone",
        },
      )
      .select("*")
      .single();

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json(
        { error: "Could not save lead" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      success: true,
      lead,
    });
  } catch (error) {
    console.error("Lead API error:", error);
    return NextResponse.json({ error: "Lead error" }, { status: 500 });
  }
}
