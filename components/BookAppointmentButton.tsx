"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type BookAppointmentButtonProps = {
  leadId: string;
  name: string | null;
  phone: string;
  service: string | null;
  preferredDate: string | null;
  slotIntervalMinutes: number;
};

export default function BookAppointmentButton({
  leadId,
  name,
  phone,
  service,
  preferredDate,
  slotIntervalMinutes,
}: BookAppointmentButtonProps) {
  const router = useRouter();
  const t = useDictionary();

  const [isOpen, setIsOpen] = useState(false);
  const [appointmentDate, setAppointmentDate] = useState("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [loading, setLoading] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  function timeToMinutes(time: string) {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  }

  function minutesToTime(totalMinutes: number) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
      2,
      "0",
    )}`;
  }

  function roundTimeToInterval(time: string) {
    if (!time) return "";

    const totalMinutes = timeToMinutes(time);
    const roundedMinutes =
      Math.round(totalMinutes / slotIntervalMinutes) * slotIntervalMinutes;

    return minutesToTime(roundedMinutes);
  }

  async function checkAvailability() {
    if (!appointmentDate.trim() || !appointmentTime.trim()) {
      setAvailabilityMessage("");
      setIsAvailable(null);
      return;
    }

    setCheckingAvailability(true);

    try {
      const res = await fetch("/api/appointments/check-availability", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointment_date: appointmentDate.trim(),
          appointment_time: appointmentTime.trim(),
          duration_minutes: durationMinutes,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Availability check failed:", data);
        setAvailabilityMessage(data.error || "Could not check availability");
        setIsAvailable(false);
        return;
      }

      setAvailabilityMessage(data.message);
      setIsAvailable(data.available);
    } catch (error) {
      console.error(error);
      setAvailabilityMessage("Could not check availability");
      setIsAvailable(false);
    } finally {
      setCheckingAvailability(false);
    }
  }

  async function handleBookAppointment() {
    if (!appointmentDate.trim() || !appointmentTime.trim()) {
      alert(t.appointmentBooking.missingDateTime);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lead_id: leadId,
          client_name: name || "",
          client_phone: phone,
          service: service || "",
          appointment_date: appointmentDate.trim(),
          appointment_time: appointmentTime.trim(),
          duration_minutes: durationMinutes,
          notes: "Created from admin leads table",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error("Appointment create failed:", data);
        alert(data.error || t.appointmentBooking.bookError);
        return;
      }

      setIsOpen(false);
      setAppointmentTime("");
      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.appointmentBooking.bookError);
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-medium transition hover:bg-gray-100">
        {t.appointmentBooking.book}
      </button>
    );
  }

  return (
    <div className="flex min-w-[220px] flex-col gap-2">
      <input
        type="date"
        value={appointmentDate}
        onChange={(event) => {
          setAppointmentDate(event.target.value);
          setAvailabilityMessage("");
          setIsAvailable(null);
        }}
        className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs text-black outline-none focus:border-black"
      />

      <input
        type="time"
        step={slotIntervalMinutes * 60}
        value={appointmentTime}
        onBlur={() => {
          if (!appointmentTime) return;

          const roundedTime = roundTimeToInterval(appointmentTime);

          if (roundedTime !== appointmentTime) {
            setAppointmentTime(roundedTime);
            setAvailabilityMessage(
              `Time was adjusted to the nearest ${slotIntervalMinutes}-minute interval: ${roundedTime}`,
            );
            setIsAvailable(null);
          }
        }}
        onChange={(event) => {
          setAppointmentTime(event.target.value);
          setAvailabilityMessage("");
          setIsAvailable(null);
        }}
        className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs text-black outline-none focus:border-black"
      />

      <select
        value={durationMinutes}
        onChange={(event) => {
          setDurationMinutes(Number(event.target.value));
          setAvailabilityMessage("");
          setIsAvailable(null);
        }}
        className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs text-black outline-none focus:border-black">
        <option value={30}>30 min</option>
        <option value={45}>45 min</option>
        <option value={60}>60 min</option>
        <option value={90}>90 min</option>
        <option value={120}>120 min</option>
      </select>

      <button
        type="button"
        onClick={checkAvailability}
        disabled={
          checkingAvailability ||
          !appointmentDate.trim() ||
          !appointmentTime.trim()
        }
        className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-medium hover:bg-gray-100 disabled:cursor-not-allowed disabled:bg-gray-200">
        {checkingAvailability
          ? t.appointmentBooking.checking
          : t.appointmentBooking.checkAvailability}
      </button>

      {availabilityMessage && (
        <p
          className={`text-xs ${
            isAvailable ? "text-green-700" : "text-red-600"
          }`}>
          {availabilityMessage}
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleBookAppointment}
          disabled={
            loading ||
            !appointmentDate.trim() ||
            !appointmentTime.trim() ||
            isAvailable === false
          }
          className="rounded-lg bg-black px-3 py-1 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400">
          {loading ? t.appointmentBooking.saving : t.appointmentBooking.save}
        </button>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="rounded-lg border border-gray-300 px-3 py-1 text-xs font-medium hover:bg-gray-100">
          {t.appointmentBooking.cancel}
        </button>
      </div>
    </div>
  );
}
