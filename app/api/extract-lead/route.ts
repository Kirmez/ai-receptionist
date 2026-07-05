import { NextRequest, NextResponse } from "next/server";
import { extractLeadFromText } from "@/lib/extractLead";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = String(body.text || "");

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
    console.error("Extract lead error:", error);

    return NextResponse.json(
      { error: "Could not extract lead" },
      { status: 500 }
    );
  }
}