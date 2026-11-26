"use client";

import { useEffect, useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type MessagePhotoProps = {
  /** conversation_messages.id — the image is loaded via
   * /api/attachments/<id>, which checks business membership and redirects
   * to a short-lived signed URL. Never a raw storage URL. */
  messageId: string;
};

/**
 * Customer photo inside a conversation thread. Tap/click opens it full
 * screen; tap anywhere, the close button, or Escape closes it.
 */
export default function MessagePhoto({ messageId }: MessagePhotoProps) {
  const t = useDictionary();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = `/api/attachments/${messageId}`;

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    // Stop the page behind the overlay from scrolling on mobile.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (failed) {
    return <p className="text-xs opacity-80">{t.conversationDetail.photoUnavailable}</p>;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- auth-gated redirect to a signed URL; next/image can't optimize it */}
        <img
          src={src}
          alt={t.conversationDetail.photoAlt}
          loading="lazy"
          onError={() => setFailed(true)}
          className="max-h-64 w-auto max-w-full object-cover"
        />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.conversationDetail.photoAlt}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 sm:p-8">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute right-3 top-3 rounded-full bg-white/15 px-4 py-2 text-sm font-medium text-white backdrop-blur hover:bg-white/25">
            {t.conversationDetail.closePhoto}
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- see above */}
          <img
            src={src}
            alt={t.conversationDetail.photoAlt}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}
    </>
  );
}
