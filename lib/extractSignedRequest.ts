import { NextRequest } from "next/server";

/**
 * Meta POSTs the deauthorize/data-deletion callbacks with a `signed_request`
 * field, either as application/x-www-form-urlencoded or JSON depending on
 * the client. Reads whichever shape shows up and returns the raw value for
 * parseSignedRequest() to verify.
 */
export async function extractSignedRequest(
  req: NextRequest,
): Promise<string | null> {
  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    const body = await req.json().catch(() => null);
    return typeof body?.signed_request === "string"
      ? body.signed_request
      : null;
  }

  const form = await req.formData().catch(() => null);
  const value = form?.get("signed_request");

  return typeof value === "string" ? value : null;
}
