const CHANNEL_BADGE_CLASSES: Record<string, string> = {
  website: "bg-violet-soft text-violet-strong",
  website_chat: "bg-violet-soft text-violet-strong",
  whatsapp: "bg-green-50 text-green-700",
  instagram: "bg-coral-soft text-coral",
};

export type ChannelKey = "website" | "whatsapp" | "instagram" | "unknown";

/**
 * Shared small colored pill styling for a lead's `source` or a
 * conversation's `channel` — same value space, same visual language,
 * used by the Leads/Appointments/Conversations mobile cards. Purely
 * visual (language-independent) — see channelDictKey for the label.
 */
export function channelBadgeClass(channel: string | null | undefined): string {
  if (!channel) return "bg-pine-soft text-pine";
  return CHANNEL_BADGE_CLASSES[channel] || "bg-pine-soft text-pine";
}

/** Maps a raw DB channel/source value to a Dictionary["channels"] key so
 * callers can render `t.channels[channelDictKey(channel)]`. */
export function channelDictKey(channel: string | null | undefined): ChannelKey {
  if (channel === "website" || channel === "website_chat") return "website";
  if (channel === "whatsapp") return "whatsapp";
  if (channel === "instagram") return "instagram";
  return "unknown";
}
