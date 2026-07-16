"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { leadStatusBadgeClass } from "@/lib/leadStatusBadge";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type LeadStatus = "new" | "contacted" | "booked" | "cancelled" | "completed";

type LeadStatusSelectProps = {
  leadId: string;
  currentStatus: LeadStatus;
  /** "table" (default) matches the desktop rows; "pill" renders as a
   * colored badge for the mobile card list, same control either way. */
  variant?: "table" | "pill";
};

const STATUSES: LeadStatus[] = [
  "new",
  "contacted",
  "booked",
  "cancelled",
  "completed",
];

export default function LeadStatusSelect({
  leadId,
  currentStatus,
  variant = "table",
}: LeadStatusSelectProps) {
  const router = useRouter();
  const t = useDictionary();

  const [status, setStatus] = useState<LeadStatus>(currentStatus);
  const [loading, setLoading] = useState(false);

  async function handleChange(nextStatus: LeadStatus) {
    setStatus(nextStatus);
    setLoading(true);

    try {
      const res = await fetch(`/api/leads/${leadId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: nextStatus,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Lead status update failed:", data);
        throw new Error(data.error || "Could not update lead status");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.leads.updateStatusError);
      setStatus(currentStatus);
    } finally {
      setLoading(false);
    }
  }

  const className =
    variant === "pill"
      ? `shrink-0 appearance-none rounded-full border-0 px-2.5 py-1 text-[11px] font-medium capitalize outline-none disabled:cursor-not-allowed disabled:opacity-50 ${leadStatusBadgeClass(status)}`
      : "rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm text-black outline-none focus:border-black disabled:cursor-not-allowed disabled:bg-gray-100";

  return (
    <select
      value={status}
      disabled={loading}
      onChange={(event) => handleChange(event.target.value as LeadStatus)}
      className={className}
    >
      {STATUSES.map((item) => (
        <option key={item} value={item}>
          {t.leadStatus[item]}
        </option>
      ))}
    </select>
  );
}
