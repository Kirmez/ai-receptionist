import { describe, it, expect } from "vitest";
import { encryptSecret, decryptSecret } from "@/lib/crypto";

describe("encryptSecret / decryptSecret", () => {
  it("round-trips a plaintext secret", () => {
    const plaintext = "IGQVJ...a-fake-instagram-access-token...xyz";
    const encrypted = encryptSecret(plaintext);
    expect(decryptSecret(encrypted)).toBe(plaintext);
  });

  it("produces a different ciphertext each time (random IV)", () => {
    const plaintext = "same-secret";
    const first = encryptSecret(plaintext);
    const second = encryptSecret(plaintext);
    expect(first).not.toBe(second);
    expect(decryptSecret(first)).toBe(plaintext);
    expect(decryptSecret(second)).toBe(plaintext);
  });

  it("rejects a malformed ciphertext instead of returning garbage", () => {
    expect(() => decryptSecret("not-a-valid-ciphertext")).toThrow();
  });

  it("rejects a tampered ciphertext (auth tag mismatch)", () => {
    const encrypted = encryptSecret("secret-value");
    const [iv, authTag, data] = encrypted.split(".");
    const tampered = [iv, authTag, data.slice(0, -2) + "AA"].join(".");
    expect(() => decryptSecret(tampered)).toThrow();
  });
});
