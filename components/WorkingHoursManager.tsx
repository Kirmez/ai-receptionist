"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type WorkingHour = {
  id?: string;
  weekday: number;
  is_open: boolean;
  start_time: string;
  end_time: string;
};

type WorkingHoursManagerProps = {
  businessId: string;
  workingHours: WorkingHour[];
};

const DAY_ORDER: { value: number; key: keyof Dictionary["workingHours"]["days"] }[] = [
  { value: 1, key: "monday" },
  { value: 2, key: "tuesday" },
  { value: 3, key: "wednesday" },
  { value: 4, key: "thursday" },
  { value: 5, key: "friday" },
  { value: 6, key: "saturday" },
  { value: 0, key: "sunday" },
];

function normalizeWorkingHours(workingHours: WorkingHour[]) {
  return DAY_ORDER.map((day) => {
    const existing = workingHours.find((item) => item.weekday === day.value);

    return {
      weekday: day.value,
      is_open: existing?.is_open ?? (day.value >= 1 && day.value <= 5),
      start_time: existing?.start_time || "10:00",
      end_time: existing?.end_time || "20:00",
    };
  });
}

export default function WorkingHoursManager({
  businessId,
  workingHours,
}: WorkingHoursManagerProps) {
  const router = useRouter();
  const t = useDictionary();

  const [rows, setRows] = useState<WorkingHour[]>(
    normalizeWorkingHours(workingHours)
  );
  const [loading, setLoading] = useState(false);

  function updateRow(
    weekday: number,
    field: keyof WorkingHour,
    value: string | boolean
  ) {
    setRows((current) =>
      current.map((row) =>
        row.weekday === weekday
          ? {
              ...row,
              [field]: value,
            }
          : row
      )
    );
  }

  async function saveWorkingHours() {
    setLoading(true);

    try {
      const res = await fetch(`/api/business/${businessId}/working-hours`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          working_hours: rows,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Working hours save failed:", data);
        throw new Error(data.error || "Could not save working hours");
      }

      router.refresh();
      alert(t.workingHours.savedAlert);
    } catch (error) {
      console.error(error);
      alert(t.workingHours.saveErrorAlert);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-8 max-w-3xl rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="text-xl font-bold">{t.workingHours.heading}</h2>

      <div className="mt-5 space-y-3">
        {rows.map((row) => {
          const day = DAY_ORDER.find((item) => item.value === row.weekday);

          return (
            <div
              key={row.weekday}
              className="grid gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 md:grid-cols-[120px_90px_1fr_1fr]"
            >
              <div className="font-medium">
                {day ? t.workingHours.days[day.key] : ""}
              </div>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={row.is_open}
                  onChange={(event) =>
                    updateRow(row.weekday, "is_open", event.target.checked)
                  }
                />
                {t.workingHours.openLabel}
              </label>

              <input
                type="time"
                value={row.start_time}
                disabled={!row.is_open}
                onChange={(event) =>
                  updateRow(row.weekday, "start_time", event.target.value)
                }
                className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black disabled:bg-gray-100"
              />

              <input
                type="time"
                value={row.end_time}
                disabled={!row.is_open}
                onChange={(event) =>
                  updateRow(row.weekday, "end_time", event.target.value)
                }
                className="rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-black disabled:bg-gray-100"
              />
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={saveWorkingHours}
        disabled={loading}
        className="mt-5 rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
      >
        {loading ? t.common.saving : t.workingHours.save}
      </button>
    </section>
  );
}
