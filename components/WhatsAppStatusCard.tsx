"use client";

import { useDictionary } from "@/lib/i18n/LocaleContext";

/**
 * Read-only — unlike Instagram, WhatsApp has no self-serve connect flow
 * in this app (whatsapp_phone_number_id is set manually by the Airila
 * team, not via an OAuth-style button here), so this only ever shows
 * status, never a "Connect" action.
 */
export default function WhatsAppStatusCard({
  connected,
}: {
  connected: boolean;
}) {
  const t = useDictionary();

  if (connected) {
    return (
      <p className="flex items-center gap-2 text-sm">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-700">
          ✓
        </span>
        <span className="font-medium text-green-700">
          {t.whatsapp.connectedDescription}
        </span>
      </p>
    );
  }

  return (
    <div>
      <p className="text-sm font-medium text-gray-700">
        {t.whatsapp.notConnectedTitle}
      </p>
      <p className="mt-1 text-sm text-gray-500">
        {t.whatsapp.notConnectedDescription}
      </p>
    </div>
  );
}
