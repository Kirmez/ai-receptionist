"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type UnsyncCalendarButtonProps = {
  appointmentId: string;
  googleCalendarEventId: string | null;
};

export default function UnsyncCalendarButton({
  appointmentId,
  googleCalendarEventId,
}: UnsyncCalendarButtonProps) {
  const router = useRouter();
  const t = useDictionary();
  const [loading, setLoading] = useState(false);

  async function handleUnsync() {
    const confirmed = confirm(t.calendarSync.confirmCancelSync);

    if (!confirmed) return;

    setLoading(true);

    try {
      const res = await fetch(
        `/api/appointments/${appointmentId}/unsync-calendar`,
        {
          method: "POST",
        },
      );

      const data = await res.json();

      if (!res.ok) {
        console.error("Calendar unsync failed:", data);
        throw new Error(data.error || "Could not remove calendar event");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error
          ? error.message
          : "Could not remove calendar event.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (!googleCalendarEventId) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={handleUnsync}
      disabled={loading}
      className="rounded-lg border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-500"
    >
      {loading ? t.calendarSync.cancellingSync : t.calendarSync.cancelSync}
    </button>
  );
}
