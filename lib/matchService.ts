import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { safeError } from "@/lib/logSafe";

export type ServiceForMatching = {
  name: string;
  variants: { name: string }[];
};

export type ServiceMatchResult = {
  /** Final string to store in appointments.service (e.g. "Botox -
   * Entrecejo" or "Limpieza facial"), or null if nothing matched. */
  resolvedService: string | null;
  /** True if a service with variants was mentioned but no specific
   * variant could be identified yet — booking should be blocked until the
   * AI asks and the client answers (see VariantSelectionNeeded). */
  needsVariantSelection: boolean;
  serviceAwaitingVariant: string | null;
  availableVariants: string[];
};

const NO_MATCH: ServiceMatchResult = {
  resolvedService: null,
  needsVariantSelection: false,
  serviceAwaitingVariant: null,
  availableVariants: [],
};

/**
 * Scans conversation text for the business's actual configured services
 * (and their variants), rather than a hardcoded keyword list — so a
 * booked appointment's `service` field reflects real catalog names
 * ("Botox - Entrecejo") instead of a generic guess. Prefers the most
 * specific match: a mentioned variant name always wins over a bare
 * service-name match, across the whole conversation (a patient often
 * names the service in one message and the zone in a later one, after
 * the AI asks).
 */
export function matchServiceFromConversationText(
  fullText: string,
  services: ServiceForMatching[],
): ServiceMatchResult {
  const normalized = fullText.toLowerCase();

  for (const service of services) {
    for (const variant of service.variants) {
      if (normalized.includes(variant.name.toLowerCase())) {
        return {
          resolvedService: `${service.name} - ${variant.name}`,
          needsVariantSelection: false,
          serviceAwaitingVariant: null,
          availableVariants: [],
        };
      }
    }
  }

  for (const service of services) {
    if (!normalized.includes(service.name.toLowerCase())) continue;

    if (service.variants.length > 0) {
      return {
        resolvedService: null,
        needsVariantSelection: true,
        serviceAwaitingVariant: service.name,
        availableVariants: service.variants.map((variant) => variant.name),
      };
    }

    return {
      resolvedService: service.name,
      needsVariantSelection: false,
      serviceAwaitingVariant: null,
      availableVariants: [],
    };
  }

  return NO_MATCH;
}

/** Loads the business's active services/variants and matches them against
 * the given conversation text. See matchServiceFromConversationText. */
export async function matchServiceFromConversation(
  businessId: string,
  fullText: string,
): Promise<ServiceMatchResult> {
  const { data: services, error } = await supabaseAdmin
    .from("services")
    .select("name, service_variants(name)")
    .eq("business_id", businessId)
    .eq("is_active", true);

  if (error || !services) {
    if (error) console.error("[matchService] services load error:", safeError(error));
    return NO_MATCH;
  }

  return matchServiceFromConversationText(
    fullText,
    services.map((service) => ({
      name: service.name,
      variants: service.service_variants || [],
    })),
  );
}
