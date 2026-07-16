"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { appointmentStatusBadgeClass } from "@/lib/appointmentStatusBadge";

type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "cancelled"
  | "completed"
  | "no_show";

type AppointmentStatusSelectProps = {
  appointmentId: string;
  currentStatus: AppointmentStatus;
  googleCalendarEventId?: string | null;
  /** "table" (default) matches the desktop rows; "pill" renders as a
   * colored badge for the mobile card list, same control either way. */
  variant?: "table" | "pill";
};

const STATUSES: AppointmentStatus[] = [
  "pending",
  "confirmed",
  "cancelled",
  "completed",
  "no_show",
];

export default function AppointmentStatusSelect({
  appointmentId,
  currentStatus,
  googleCalendarEventId,
  variant = "table",
}: AppointmentStatusSelectProps) {
  const router = useRouter();
  const [status, setStatus] = useState<AppointmentStatus>(currentStatus);
  const [loading, setLoading] = useState(false);

  async function handleChange(nextStatus: AppointmentStatus) {
    if (nextStatus === "cancelled" && googleCalendarEventId) {
      alert(
        "This appointment is synced with Google Calendar. Use the Cancel button to remove it from calendar and cancel it.",
      );
      return;
    }
    setStatus(nextStatus);
    setLoading(true);

    try {
      const res = await fetch(`/api/appointments/${appointmentId}/status`, {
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
        console.error("Status update failed:", data);
        throw new Error(data.error || "Could not update status");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Could not update appointment status.");
      setStatus(currentStatus);
    } finally {
      setLoading(false);
    }
  }

  const className =
    variant === "pill"
      ? `shrink-0 appearance-none rounded-full border-0 px-2.5 py-1 text-[11px] font-medium capitalize outline-none disabled:cursor-not-allowed disabled:opacity-50 ${appointmentStatusBadgeClass(status)}`
      : "rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm text-black outline-none focus:border-black disabled:cursor-not-allowed disabled:bg-gray-100";

  return (
    <select
      value={status}
      disabled={loading}
      onChange={(event) =>
        handleChange(event.target.value as AppointmentStatus)
      }
      className={className}>
      {STATUSES.map((item) => (
        <option key={item} value={item}>
          {item}
        </option>
      ))}
    </select>
  );
}
