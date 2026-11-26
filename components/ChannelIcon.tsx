import { Globe } from "lucide-react";

/**
 * Small channel mark next to a contact's name. lucide-react dropped brand
 * icons, so WhatsApp and Instagram are minimal inline SVGs.
 */
export default function ChannelIcon({
  channel,
  label,
  className = "h-4 w-4",
}: {
  channel: string | null;
  label: string;
  className?: string;
}) {
  if (channel === "whatsapp") {
    return (
      <svg viewBox="0 0 24 24" role="img" aria-label={label} className={`${className} shrink-0 text-[#25D366]`} fill="currentColor">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4a.5.5 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
      </svg>
    );
  }

  if (channel === "instagram") {
    return (
      <svg viewBox="0 0 24 24" role="img" aria-label={label} className={`${className} shrink-0 text-[#E1306C]`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  return <Globe role="img" aria-label={label} className={`${className} shrink-0 text-pine/50`} />;
}
