const CHANNEL_BADGE_CLASSES: Record<string, string> = {
  website: "bg-violet-soft text-violet-strong",
  website_chat: "bg-violet-soft text-violet-strong",
  whatsapp: "bg-green-50 text-green-700",
  instagram: "bg-coral-soft text-coral",
};

const CHANNEL_LABELS: Record<string, string> = {
  website: "Website",
  website_chat: "Website",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
};

/**
 * Shared small colored pill styling for a lead's `source` or a
 * conversation's `channel` — same value space, same visual language,
 * used by the Leads/Appointments/Conversations mobile cards.
 */
export function channelBadgeClass(channel: string | null | undefined): string {
  if (!channel) return "bg-pine-soft text-pine";
  return CHANNEL_BADGE_CLASSES[channel] || "bg-pine-soft text-pine";
}

export function channelLabel(channel: string | null | undefined): string {
  if (!channel) return "Unknown";
  return CHANNEL_LABELS[channel] || channel;
}
