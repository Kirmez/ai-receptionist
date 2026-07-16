"use client";

import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

export default function AvailableSlotsTester() {
  const t = useDictionary();
  const [date, setDate] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [slots, setSlots] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function loadSlots() {
    if (!date) return;

    setLoading(true);
    setMessage("");
    setSlots([]);

    try {
      const res = await fetch("/api/appointments/available-slots", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          date,
          duration_minutes: durationMinutes,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not load slots");
      }

      setSlots(data.slots || []);
      setMessage(data.message || "");
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "Could not load slots");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-8 max-w-3xl rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="text-xl font-bold">{t.availableSlots.heading}</h2>

      <div className="mt-5 grid gap-3 md:grid-cols-[1fr_160px_160px]">
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.target.value)}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <select
          value={durationMinutes}
          onChange={(event) => setDurationMinutes(Number(event.target.value))}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        >
          <option value={30}>30 min</option>
          <option value={45}>45 min</option>
          <option value={60}>60 min</option>
          <option value={90}>90 min</option>
          <option value={120}>120 min</option>
        </select>

        <button
          type="button"
          onClick={loadSlots}
          disabled={loading || !date}
          className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          {loading ? t.availableSlots.loading : t.availableSlots.loadSlots}
        </button>
      </div>

      {message && <p className="mt-4 text-sm text-gray-600">{message}</p>}

      {!!slots.length && (
        <div className="mt-4 flex flex-wrap gap-2">
          {slots.map((slot) => (
            <span
              key={slot}
              className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700"
            >
              {slot}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}