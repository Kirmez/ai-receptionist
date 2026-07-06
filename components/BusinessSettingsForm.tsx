"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type BusinessSettingsFormProps = {
  business: {
    id: string;
    name: string;
    location: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
    opening_hours: string | null;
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

  const [name, setName] = useState(business.name || "");
  const [location, setLocation] = useState(business.location || "");
  const [phone, setPhone] = useState(business.phone || "");
  const [email, setEmail] = useState(business.email || "");
  const [website, setWebsite] = useState(business.website || "");
  const [openingHours, setOpeningHours] = useState(
    business.opening_hours || "",
  );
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
          opening_hours: openingHours,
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
      alert("Business settings saved.");
    } catch (error) {
      console.error(error);
      alert("Could not save business settings.");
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
          placeholder="Business name"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder="Location"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="Phone"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="Email"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
          placeholder="Website"
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <textarea
          value={openingHours}
          onChange={(event) => setOpeningHours(event.target.value)}
          placeholder="Opening hours"
          rows={3}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <select
          value={defaultLanguage}
          onChange={(event) => setDefaultLanguage(event.target.value)}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black">
          <option value="es">Spanish</option>
          <option value="en">English</option>
          <option value="ru">Russian</option>
        </select>

        <label className="grid gap-1 text-sm">
          <span className="font-medium">Google Calendar ID</span>
          <input
            value={googleCalendarId}
            onChange={(event) => setGoogleCalendarId(event.target.value)}
            placeholder="e.g. your-clinic@group.calendar.google.com"
            className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
          />
          <span className="text-xs text-gray-500">
            Make sure the shared service account is invited to this calendar.
          </span>
        </label>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <label className="grid gap-1 text-sm">
            <span className="font-medium">Slot interval</span>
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
          {loading ? "Saving..." : "Save settings"}
        </button>
      </div>
    </form>
  );
}
