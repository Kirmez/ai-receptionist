import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { extractSignedRequest } from "@/lib/extractSignedRequest";

describe("extractSignedRequest", () => {
  it("reads signed_request from a JSON body", async () => {
    const req = new NextRequest("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ signed_request: "abc.def" }),
    });

    expect(await extractSignedRequest(req)).toBe("abc.def");
  });

  it("reads signed_request from a form-urlencoded body", async () => {
    const req = new NextRequest("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "signed_request=abc.def&other=1",
    });

    expect(await extractSignedRequest(req)).toBe("abc.def");
  });

  it("returns null when signed_request is missing from a JSON body", async () => {
    const req = new NextRequest("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ other: 1 }),
    });

    expect(await extractSignedRequest(req)).toBeNull();
  });

  it("returns null for a malformed JSON body instead of throwing", async () => {
    const req = new NextRequest("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not valid json",
    });

    expect(await extractSignedRequest(req)).toBeNull();
  });

  it("returns null when signed_request is missing from a form body", async () => {
    const req = new NextRequest("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "other=1",
    });

    expect(await extractSignedRequest(req)).toBeNull();
  });
});
