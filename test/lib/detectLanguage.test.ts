import { describe, it, expect } from "vitest";
import { establishConversationLanguage } from "@/lib/detectLanguage";
import type { ChatMessage } from "@/types/chat";

function user(content: string): ChatMessage {
  return { role: "user", content };
}
function assistant(content: string): ChatMessage {
  return { role: "assistant", content };
}

describe("establishConversationLanguage", () => {
  it("falls back to the given fallback for a brand new conversation with no signal", () => {
    expect(establishConversationLanguage([], "en")).toBe("en");
    expect(establishConversationLanguage([user("👍")], "en")).toBe("en");
  });

  it("defaults to Spanish when no fallback is given and no signal exists", () => {
    expect(establishConversationLanguage([user("👍")])).toBe("es");
  });

  it("detects English from a distinctive short question", () => {
    expect(establishConversationLanguage([user("How much does it cost?")])).toBe(
      "en",
    );
  });

  it("detects Spanish from a distinctive short question", () => {
    expect(establishConversationLanguage([user("¿Cuánto cuesta el botox?")])).toBe(
      "es",
    );
  });

  it("stays on the established language when the latest message is ambiguous", () => {
    const messages = [
      user("How much does the treatment cost?"),
      assistant("It costs 200 euros."),
      user("ok"),
    ];
    expect(establishConversationLanguage(messages, "es")).toBe("en");
  });

  it("honors an explicit request to switch language, overriding the carrier sentence's own language", () => {
    // "habla en inglés" is itself Spanish text, but it's asking for English.
    const messages = [
      user("¿Cuánto cuesta?"),
      assistant("Cuesta 200 euros."),
      user("habla en inglés por favor"),
    ];
    expect(establishConversationLanguage(messages)).toBe("en");
  });

  it("switches language on a later message and stays there for subsequent ambiguous ones", () => {
    const messages = [
      user("¿Cuánto cuesta el botox?"),
      assistant("Cuesta 200 euros."),
      user("Can you switch to English please?"),
    ];
    expect(establishConversationLanguage(messages)).toBe("en");
  });

  it("only considers user messages, not assistant replies", () => {
    const messages = [
      user("👍"),
      assistant("This is a long assistant reply written entirely in English."),
    ];
    // No user message gives a signal — assistant text must not count.
    expect(establishConversationLanguage(messages, "es")).toBe("es");
  });

  it("does not switch language on a short throwaway affirmation", () => {
    const messages = [
      user("¿Cuánto cuesta el botox?"),
      assistant("Cuesta 200 euros."),
      user("yes"),
    ];
    // "yes" alone is a throwaway word that must not force a switch away
    // from the already-established Spanish conversation.
    expect(establishConversationLanguage(messages)).toBe("es");
  });
});
