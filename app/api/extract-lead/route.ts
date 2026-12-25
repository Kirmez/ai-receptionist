import { NextRequest, NextResponse } from "next/server";
import { extractLeadFromText } from "@/lib/extractLead";
import { checkRateLimit, getClientIp, tooManyRequests } from "@/lib/rateLimit";
import { safeError } from "@/lib/logSafe";

const MAX_TEXT_LENGTH = 4000;

export async function POST(req: NextRequest) {
  try {
    const rl = await checkRateLimit(`extract-lead:${getClientIp(req)}`, 20, 60);
    if (!rl.ok) return tooManyRequests(rl.retryAfterSeconds);

    const body = await req.json();
    const text = String(body.text || "").slice(0, MAX_TEXT_LENGTH);

    if (!text.trim()) {
      return NextResponse.json(
        { error: "Text is required" },
        { status: 400 }
      );
    }

    const lead = extractLeadFromText(text);

    return NextResponse.json({
      lead,
      isLead: Boolean(lead.phone),
    });
  } catch (error) {
    console.error("Extract lead error:", safeError(error));

    return NextResponse.json(
      { error: "Could not extract lead" },
      { status: 500 }
    );
  }
}
