"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type LeadStatus = "new" | "contacted" | "booked" | "cancelled" | "completed";

type LeadStatusSelectProps = {
  leadId: string;
  currentStatus: LeadStatus;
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
}: LeadStatusSelectProps) {
  const router = useRouter();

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
      alert("Could not update lead status.");
      setStatus(currentStatus);
    } finally {
      setLoading(false);
    }
  }

  return (
    <select
      value={status}
      disabled={loading}
      onChange={(event) => handleChange(event.target.value as LeadStatus)}
      className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm text-black outline-none focus:border-black disabled:cursor-not-allowed disabled:bg-gray-100"
    >
      {STATUSES.map((item) => (
        <option key={item} value={item}>
          {item}
        </option>
      ))}
    </select>
  );
}