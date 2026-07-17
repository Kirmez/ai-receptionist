"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type ClosedDate = {
  id: string;
  closed_date: string;
  reason: string | null;
};

type ClosedDatesManagerProps = {
  businessId: string;
  closedDates: ClosedDate[];
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function ClosedDatesManager({
  businessId,
  closedDates,
}: ClosedDatesManagerProps) {
  const router = useRouter();
  const t = useDictionary();

  const [closedDate, setClosedDate] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  async function addClosedDate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!closedDate) return;

    if (closedDate < todayIso()) {
      alert(t.closedDates.pastDateError);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`/api/business/${businessId}/closed-dates`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          closed_date: closedDate,
          reason: reason.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Create closed date failed:", data);
        if (res.status === 409) {
          alert(t.closedDates.duplicateError);
        } else {
          throw new Error(data.error || "Could not create closed date");
        }
        return;
      }

      setClosedDate("");
      setReason("");
      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.closedDates.createError);
    } finally {
      setLoading(false);
    }
  }

  async function deleteClosedDate(id: string) {
    const confirmed = confirm(t.closedDates.confirmDelete);

    if (!confirmed) return;

    try {
      const res = await fetch(`/api/closed-dates/${id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Delete closed date failed:", data);
        throw new Error(data.error || "Could not delete closed date");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.closedDates.deleteError);
    }
  }

  return (
    <section className="mt-8 max-w-3xl rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="text-xl font-bold">{t.closedDates.heading}</h2>
      <p className="mt-1 text-sm text-gray-600">{t.closedDates.description}</p>

      <form
        onSubmit={addClosedDate}
        className="mt-5 grid gap-3 sm:grid-cols-[160px_1fr_auto]"
      >
        <input
          type="date"
          value={closedDate}
          min={todayIso()}
          onChange={(event) => setClosedDate(event.target.value)}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder={t.closedDates.reasonPlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />

        <button
          type="submit"
          disabled={loading || !closedDate}
          className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          {loading ? t.common.adding : t.closedDates.addClosedDate}
        </button>
      </form>

      <div className="mt-6 space-y-2">
        {closedDates.map((row) => (
          <div
            key={row.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3"
          >
            <div className="min-w-0">
              <p className="font-medium">{formatDate(row.closed_date)}</p>
              {row.reason && (
                <p className="text-sm text-gray-600">{row.reason}</p>
              )}
            </div>

            <button
              type="button"
              onClick={() => deleteClosedDate(row.id)}
              className="shrink-0 rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100"
            >
              {t.common.delete}
            </button>
          </div>
        ))}

        {!closedDates.length && (
          <p className="text-sm text-gray-500">{t.closedDates.empty}</p>
        )}
      </div>
    </section>
  );
}
