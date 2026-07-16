"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type BusinessSettingsFormProps = {
  business: {
    id: string;
    name: string;
    location: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    default_language: string | null;
    workday_start: string | null;
    workday_end: string | null;
    slot_interval_minutes: number | null;
    open_weekdays: number[] | null;
    google_calendar_id: string | null;
  };
};

export default function BusinessSettingsForm({
  business,
}: BusinessSettingsFormProps) {
  const router = useRouter();
  const t = useDictionary();

  const [name, setName] = useState(business.name || "");
  const [location, setLocation] = useState(business.location || "");
  const [phone, setPhone] = useState(business.phone || "");
  const [email, setEmail] = useState(business.email || "");
  const [website, setWebsite] = useState(business.website || "");
  const [defaultLanguage, setDefaultLanguage] = useState(
    business.default_language || "es",
  );

  const [googleCalendarId, setGoogleCalendarId] = useState(
    business.google_calendar_id || "",
  );

  const [slotIntervalMinutes, setSlotIntervalMinutes] = useState(
    business.slot_interval_minutes || 30,
  );

  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);

    try {
      const res = await fetch(`/api/business/${business.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          location,
          phone,
          email,
          website,
          default_language: defaultLanguage,
          slot_interval_minutes: slotIntervalMinutes,
          google_calendar_id: googleCalendarId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Business update failed:", data);
        throw new Error(data.error || "Could not update business");
      }

      router.refresh();
      alert(t.businessForm.savedAlert);
    } catch (error) {
      console.error(error);
      alert(t.businessForm.saveErrorAlert);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl rounded-2xl border border-gray-200 bg-white p-6">
      <div className="grid gap-4">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t.businessForm.namePlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder={t.businessForm.locationPlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder={t.businessForm.phonePlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder={t.businessForm.emailPlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          placeholder={t.businessForm.websitePlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <p className="text-xs text-gray-500">{t.businessForm.workingHoursNote}</p>

        <label className="grid gap-1 text-sm">
          <span className="font-medium">{t.businessForm.aiReplyLanguageLabel}</span>
          <select
            value={defaultLanguage}
            onChange={(event) => setDefaultLanguage(event.target.value)}
            className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black">
            <option value="es">{t.businessForm.languageSpanish}</option>
            <option value="en">{t.businessForm.languageEnglish}</option>
            <option value="ru">{t.businessForm.languageRussian}</option>
          </select>
        </label>

        <label className="grid gap-1 text-sm">
          <span className="font-medium">{t.businessForm.googleCalendarLabel}</span>
          <input
            value={googleCalendarId}
            onChange={(event) => setGoogleCalendarId(event.target.value)}
            placeholder={t.businessForm.googleCalendarPlaceholder}
            className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <span className="text-xs text-gray-500">
            {t.businessForm.googleCalendarHelp}
          </span>
        </label>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="grid gap-1 text-sm">
            <span className="font-medium">{t.businessForm.slotInterval}</span>
            <select
              value={slotIntervalMinutes}
              onChange={(event) =>
                setSlotIntervalMinutes(Number(event.target.value))
              }
              className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black">
              <option value={15}>15 min</option>
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
              <option value={60}>60 min</option>
            </select>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400">
          {loading ? t.common.saving : t.businessForm.saveSettings}
        </button>
      </div>
    </form>
  );
}
