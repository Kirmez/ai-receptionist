"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type SyncCalendarButtonProps = {
  appointmentId: string;
  googleCalendarEventId: string | null;
  status: string | null;
};

export default function SyncCalendarButton({
  appointmentId,
  googleCalendarEventId,
  status,
}: SyncCalendarButtonProps) {
  const router = useRouter();
  const t = useDictionary();
  const [loading, setLoading] = useState(false);

  async function handleSync() {
    setLoading(true);

    try {
      const res = await fetch(
        `/api/appointments/${appointmentId}/sync-calendar`,
        {
          method: "POST",
        },
      );

      const data = await res.json();

      if (!res.ok) {
        console.error("Calendar sync failed:", data);
        throw new Error(data.error || "Could not sync calendar");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Could not sync calendar.");
    } finally {
      setLoading(false);
    }
  }

  if (googleCalendarEventId) {
    return (
      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
        {t.calendarSync.synced}
      </span>
    );
  }

  if (status !== "confirmed") {
    return (
      <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-500">
        {t.calendarSync.confirmFirst}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={handleSync}
      disabled={loading}
      className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:bg-gray-200">
      {loading ? t.calendarSync.syncing : t.calendarSync.sync}
    </button>
  );
}
