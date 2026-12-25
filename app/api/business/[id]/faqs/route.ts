import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const CreateFaqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    if (id !== business.businessId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();

    const parsed = CreateFaqSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid FAQ data", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from("business_faqs")
      .insert({
        business_id: id,
        question: parsed.data.question,
        answer: parsed.data.answer,
      })
      .select("*")
      .single();

    if (error) {
      console.error("Create FAQ error:", safeError(error));

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      faq: data,
    });
  } catch (error) {
    console.error("FAQ API error:", safeError(error));

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "FAQ error" },
      { status: 500 },
    );
  }
}
