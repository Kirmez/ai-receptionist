import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function renderStatusPage(title: string, message: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
  </head>
  <body style="font-family: system-ui, sans-serif; max-width: 32rem; margin: 4rem auto; padding: 0 1rem; color: #111;">
    <h1>${title}</h1>
    <p>${message}</p>
  </body>
</html>`;
}

/**
 * The page Meta's required data-deletion status URL points to. Instagram
 * users land here after requesting deletion, to confirm it went through.
 */
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");

  if (!id) {
    return new NextResponse(
      renderStatusPage("Missing confirmation code", "No id was provided."),
      { status: 400, headers: { "content-type": "text/html; charset=utf-8" } },
    );
  }

  const { data } = await supabaseAdmin
    .from("deletion_requests")
    .select("status, created_at")
    .eq("confirmation_code", id)
    .maybeSingle();

  if (!data) {
    return new NextResponse(
      renderStatusPage(
        "Request not found",
        "No deletion request matches this confirmation code.",
      ),
      { status: 404, headers: { "content-type": "text/html; charset=utf-8" } },
    );
  }

  const message =
    data.status === "completed"
      ? "Your data deletion request has been completed."
      : "Your data deletion request is being processed.";

  return new NextResponse(renderStatusPage("Data deletion status", message), {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
