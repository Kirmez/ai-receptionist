import { describe, it, expect } from "vitest";
import {
  matchServiceFromConversationText,
  type ServiceForMatching,
} from "@/lib/matchService";

const SERVICES: ServiceForMatching[] = [
  { name: "Botox", variants: [{ name: "Entrecejo" }, { name: "Frente" }] },
  { name: "Limpieza facial", variants: [] },
  { name: "Ácido hialurónico", variants: [{ name: "Labios" }] },
];

describe("matchServiceFromConversationText", () => {
  it("returns no match when nothing in the text mentions a configured service", () => {
    const result = matchServiceFromConversationText(
      "¿Cuáles son vuestros horarios?",
      SERVICES,
    );
    expect(result.resolvedService).toBeNull();
    expect(result.needsVariantSelection).toBe(false);
  });

  it("resolves a service with no variants directly", () => {
    const result = matchServiceFromConversationText(
      "Quiero reservar una limpieza facial",
      SERVICES,
    );
    expect(result.resolvedService).toBe("Limpieza facial");
    expect(result.needsVariantSelection).toBe(false);
  });

  it("flags needsVariantSelection when a variant-having service is mentioned without a variant", () => {
    const result = matchServiceFromConversationText(
      "Me interesa el botox",
      SERVICES,
    );
    expect(result.resolvedService).toBeNull();
    expect(result.needsVariantSelection).toBe(true);
    expect(result.serviceAwaitingVariant).toBe("Botox");
    expect(result.availableVariants).toEqual(["Entrecejo", "Frente"]);
  });

  it("resolves service + variant together when a variant name is mentioned", () => {
    const result = matchServiceFromConversationText(
      "Quiero botox en el entrecejo",
      SERVICES,
    );
    expect(result.resolvedService).toBe("Botox - Entrecejo");
    expect(result.needsVariantSelection).toBe(false);
  });

  it("resolves the variant even if only the variant name (not the service name) is mentioned", () => {
    const result = matchServiceFromConversationText(
      "Quiero algo para los labios",
      SERVICES,
    );
    expect(result.resolvedService).toBe("Ácido hialurónico - Labios");
  });

  it("prefers the most specific (variant) match across the whole conversation", () => {
    // Simulates the real flow: the AI asks for the variant in a separate
    // turn, and the full conversation text (both messages concatenated)
    // is passed in — a bare service mention plus a later variant mention
    // must resolve to the specific variant, not stay stuck asking again.
    const fullText =
      "user: Me interesa el botox\nassistant: ¿Qué zona te interesa?\nuser: el entrecejo";
    const result = matchServiceFromConversationText(fullText, SERVICES);
    expect(result.resolvedService).toBe("Botox - Entrecejo");
    expect(result.needsVariantSelection).toBe(false);
  });

  it("matching is case-insensitive", () => {
    const result = matchServiceFromConversationText("BOTOX ENTRECEJO", SERVICES);
    expect(result.resolvedService).toBe("Botox - Entrecejo");
  });
});
