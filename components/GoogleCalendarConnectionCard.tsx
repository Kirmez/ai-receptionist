"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type GoogleCalendarConnectionCardProps = {
  businessId: string;
  businessName: string;
  googleCalendarId: string | null;
};

export default function GoogleCalendarConnectionCard({
  businessId,
  businessName,
  googleCalendarId,
}: GoogleCalendarConnectionCardProps) {
  const router = useRouter();
  const t = useDictionary();

  const [value, setValue] = useState(googleCalendarId || "");
  const [saving, setSaving] = useState(false);
  const connected = Boolean(googleCalendarId);

  async function save(nextValue: string) {
    setSaving(true);

    try {
      const res = await fetch(`/api/business/${businessId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: businessName,
          google_calendar_id: nextValue,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not save");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.googleCalendar.saveErrorAlert);
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save(value);
  }

  function handleRemove() {
    if (!confirm(t.googleCalendar.confirmRemove)) return;
    setValue("");
    save("");
  }

  return (
    <div>
      <p className="text-sm text-gray-600">{t.googleCalendar.description}</p>

      {connected && (
        <p className="mt-4 flex items-center gap-2 text-sm">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-700">
            ✓
          </span>
          <span className="font-medium text-green-700">
            {t.googleCalendar.connectedLabel}: {googleCalendarId}
          </span>
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-4">
        <label className="grid gap-1 text-sm">
          <span className="font-medium">{t.googleCalendar.label}</span>
          <input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={t.googleCalendar.placeholder}
            className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <span className="text-xs text-gray-500">{t.googleCalendar.help}</span>
        </label>

        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving || !value.trim()}
            className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {saving ? t.common.saving : t.googleCalendar.save}
          </button>
          {connected && (
            <button
              type="button"
              onClick={handleRemove}
              disabled={saving}
              className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-black disabled:cursor-not-allowed disabled:text-gray-400"
            >
              {t.googleCalendar.remove}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
