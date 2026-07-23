"use client";

import { useState } from "react";

export type OnboardingRow = {
  id: string;
  name: string;
  createdAt: string | null;
  whatsappConnected: boolean;
  instagramConnected: boolean;
  calendarConnected: boolean;
  servicesAdded: boolean;
  workingHoursSet: boolean;
  termsAcceptedAt: string | null;
  notes: string | null;
  stepsComplete: number;
};

const TOTAL_STEPS = 6;

function StatusDot({ done }: { done: boolean }) {
  return (
    <span
      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${
        done ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"
      }`}
      title={done ? "Done" : "Pending"}
    >
      {done ? "✓" : "–"}
    </span>
  );
}

/**
 * Internal-only onboarding tracker — deliberately a plain table, no
 * mobile-card redesign like the client-facing admin pages. Whatsapp/
 * Instagram/Calendar/Services/Hours are read-only (computed server-side
 * from real data, see app/admin/onboarding/page.tsx); only "Terms" and
 * "Notes" are actually editable here, saved via PATCH
 * /api/admin/onboarding/[id].
 */
export default function OnboardingTable({
  rows: initialRows,
  highlightId,
}: {
  rows: OnboardingRow[];
  highlightId?: string;
}) {
  const [rows, setRows] = useState(initialRows);
  const [savingId, setSavingId] = useState<string | null>(null);

  async function updateBusiness(
    id: string,
    patch: { notes?: string; termsAccepted?: boolean },
  ) {
    setSavingId(id);
    try {
      const res = await fetch(`/api/admin/onboarding/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      if (!res.ok) throw new Error("Save failed");
      const data = await res.json();

      setRows((prev) =>
        prev.map((r) => {
          if (r.id !== id) return r;

          const termsAcceptedAt = data.business.onboarding_terms_accepted_at;
          return {
            ...r,
            notes: data.business.onboarding_notes,
            termsAcceptedAt,
            stepsComplete: [
              r.whatsappConnected,
              r.instagramConnected,
              r.calendarConnected,
              r.servicesAdded,
              r.workingHoursSet,
              Boolean(termsAcceptedAt),
            ].filter(Boolean).length,
          };
        }),
      );
    } catch (error) {
      console.error(error);
      alert("Could not save — try again.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200">
      <table className="w-full min-w-225 border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="px-3 py-2 font-medium">Business</th>
            <th className="px-3 py-2 font-medium">Created</th>
            <th className="px-3 py-2 text-center font-medium">WhatsApp</th>
            <th className="px-3 py-2 text-center font-medium">Instagram</th>
            <th className="px-3 py-2 text-center font-medium">Calendar</th>
            <th className="px-3 py-2 text-center font-medium">
              Services/FAQs
            </th>
            <th className="px-3 py-2 text-center font-medium">Hours</th>
            <th className="px-3 py-2 text-center font-medium">Terms</th>
            <th className="px-3 py-2 font-medium">Progress</th>
            <th className="px-3 py-2 font-medium">Notes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              className={`border-b border-gray-100 align-top ${
                row.id === highlightId ? "bg-yellow-50" : ""
              }`}
            >
              <td className="px-3 py-2 font-medium">{row.name}</td>
              <td className="px-3 py-2 whitespace-nowrap text-gray-500">
                {row.createdAt
                  ? new Date(row.createdAt).toLocaleDateString()
                  : "—"}
              </td>
              <td className="px-3 py-2 text-center">
                <StatusDot done={row.whatsappConnected} />
              </td>
              <td className="px-3 py-2 text-center">
                <StatusDot done={row.instagramConnected} />
              </td>
              <td className="px-3 py-2 text-center">
                <StatusDot done={row.calendarConnected} />
              </td>
              <td className="px-3 py-2 text-center">
                <StatusDot done={row.servicesAdded} />
              </td>
              <td className="px-3 py-2 text-center">
                <StatusDot done={row.workingHoursSet} />
              </td>
              <td className="px-3 py-2 text-center">
                <input
                  type="checkbox"
                  checked={Boolean(row.termsAcceptedAt)}
                  disabled={savingId === row.id}
                  onChange={(e) =>
                    updateBusiness(row.id, { termsAccepted: e.target.checked })
                  }
                  title={
                    row.termsAcceptedAt
                      ? `Accepted ${new Date(row.termsAcceptedAt).toLocaleString()}`
                      : "Not accepted"
                  }
                />
              </td>
              <td className="px-3 py-2 font-medium whitespace-nowrap">
                {row.stepsComplete}/{TOTAL_STEPS}
              </td>
              <td className="px-3 py-2">
                <textarea
                  defaultValue={row.notes || ""}
                  placeholder="e.g. waiting on their gestor"
                  rows={2}
                  disabled={savingId === row.id}
                  className="w-56 resize-y rounded border border-gray-300 p-1.5 text-xs"
                  onBlur={(e) => {
                    if (e.target.value !== (row.notes || "")) {
                      updateBusiness(row.id, { notes: e.target.value });
                    }
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
