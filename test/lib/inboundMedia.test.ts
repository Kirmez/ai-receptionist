import { describe, it, expect } from "vitest";
import { buildAttachmentPath, photoPlaceholderForAi } from "@/lib/inboundMedia";

describe("buildAttachmentPath", () => {
  it("starts with business_id and is deterministic per Meta message id", () => {
    const a = buildAttachmentPath("biz-1", "conv-1", "wamid.HBg=/x", "image/jpeg");
    const b = buildAttachmentPath("biz-1", "conv-1", "wamid.HBg=/x", "image/jpeg");
    expect(a).toBe(b);
    expect(a.startsWith("biz-1/conv-1/")).toBe(true);
    expect(a).not.toContain("..");
    expect(a.split("/")).toHaveLength(3);
    expect(a.endsWith(".jpg")).toBe(true);
  });
});

describe("photoPlaceholderForAi", () => {
  it("tells the model a photo arrived without any image content, keeping the caption", () => {
    expect(photoPlaceholderForAi(null)).toContain("You cannot see it");
    expect(photoPlaceholderForAi("mi sofá")).toMatch(/mi sofá$/);
  });
});
