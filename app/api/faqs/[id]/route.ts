import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getCurrentBusiness } from "@/lib/getCurrentBusiness";
import { safeError } from "@/lib/logSafe";

const UpdateFaqSchema = z.object({
  question: z.string().min(1),
  answer: z.string().min(1),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(req: NextRequest, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json();

    const parsed = UpdateFaqSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid FAQ data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("business_faqs")
      .update({
        question: parsed.data.question,
        answer: parsed.data.answer,
      })
      .eq("id", id)
      .eq("business_id", business.businessId)
      .select("*")
      .single();

    if (error) {
      console.error("Update FAQ error:", safeError(error));

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      faq: data,
    });
  } catch (error) {
    console.error("Update FAQ API error:", safeError(error));

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Update FAQ error" },
      { status: 500 }
    );
  }
}

export async function DELETE(_: Request, context: RouteContext) {
  try {
    const business = await getCurrentBusiness();

    if (!business) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const { error } = await supabaseAdmin
      .from("business_faqs")
      .delete()
      .eq("id", id)
      .eq("business_id", business.businessId);

    if (error) {
      console.error("Delete FAQ error:", safeError(error));

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error("Delete FAQ API error:", safeError(error));

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Delete FAQ error" },
      { status: 500 }
    );
  }
}