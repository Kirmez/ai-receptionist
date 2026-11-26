"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const WEEKDAYS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

type SimilarBusiness = { id: string; name: string };

export default function NewBusinessForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [timezone, setTimezone] = useState("Europe/Madrid");
  const [defaultLanguage, setDefaultLanguage] = useState("es");
  const [workdayStart, setWorkdayStart] = useState("10:00");
  const [workdayEnd, setWorkdayEnd] = useState("20:00");
  const [slotInterval, setSlotInterval] = useState(60);
  const [openWeekdays, setOpenWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [ownerEmail, setOwnerEmail] = useState("");
  const [bookingEnabled, setBookingEnabled] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState<
    SimilarBusiness[] | null
  >(null);
  const [resultMessage, setResultMessage] = useState("");

  function toggleWeekday(value: number) {
    setOpenWeekdays((prev) =>
      prev.includes(value)
        ? prev.filter((d) => d !== value)
        : [...prev, value].sort(),
    );
  }

  async function submit(confirmDuplicate: boolean) {
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/admin/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          location,
          phone,
          email,
          website,
          timezone,
          default_language: defaultLanguage,
          workday_start: workdayStart,
          workday_end: workdayEnd,
          slot_interval_minutes: slotInterval,
          open_weekdays: openWeekdays,
          owner_email: ownerEmail,
          booking_enabled: bookingEnabled,
          confirm_duplicate: confirmDuplicate,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not create business");
        return;
      }

      if (data.duplicateWarning) {
        setDuplicateWarning(data.similarBusinesses);
        return;
      }

      setDuplicateWarning(null);

      const ownerMessage =
        data.ownerLinkResult === "linked_existing"
          ? "Existing account linked as owner."
          : data.ownerLinkResult === "invited"
            ? "No existing account found — invite email sent."
            : typeof data.ownerLinkResult === "string" &&
                data.ownerLinkResult.startsWith("error:")
              ? `Owner linking failed: ${data.ownerLinkResult.slice(7)}`
              : "";

      setResultMessage(
        `"${data.business.name}" created.${ownerMessage ? ` ${ownerMessage}` : ""} Redirecting…`,
      );

      setTimeout(() => {
        router.push(`/admin/onboarding?highlight=${data.business.id}`);
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create business");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim() || !timezone.trim() || !workdayStart || !workdayEnd) {
      setError("Name, timezone, and workday hours are required.");
      return;
    }

    submit(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <p className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {resultMessage && (
        <p className="rounded border border-green-300 bg-green-50 p-3 text-sm text-green-700">
          {resultMessage}
        </p>
      )}

      {duplicateWarning && (
        <div className="rounded border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-800">
          <p className="font-medium">
            A similar business name already exists:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {duplicateWarning.map((b) => (
              <li key={b.id}>{b.name}</li>
            ))}
          </ul>
          <button
            type="button"
            disabled={submitting}
            onClick={() => submit(true)}
            className="mt-2 rounded border border-yellow-400 bg-white px-3 py-1.5 text-sm font-medium hover:bg-yellow-100"
          >
            Create anyway
          </button>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-700">
          Business details
        </h2>

        <div>
          <label className="block text-sm font-medium">Name *</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Phone</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Website</label>
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
            />
          </div>
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={bookingEnabled}
            onChange={(e) => setBookingEnabled(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            <span className="font-medium">AI books appointments</span>
            <span className="block text-xs text-gray-500">
              Turn off for businesses that quote case by case (e.g. from a
              photo): the AI only explains the business and answers
              questions, and never proposes dates or books anything.
            </span>
          </span>
        </label>
      </section>

      <section className="space-y-3 border-t border-gray-200 pt-4">
        <h2 className="text-sm font-semibold text-gray-700">
          Schedule &amp; locale
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium">Timezone *</label>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              required
              className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">
              Default language
            </label>
            <input
              value={defaultLanguage}
              onChange={(e) => setDefaultLanguage(e.target.value)}
              className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-sm font-medium">
              Workday start *
            </label>
            <input
              type="time"
              value={workdayStart}
              onChange={(e) => setWorkdayStart(e.target.value)}
              required
              className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">
              Workday end *
            </label>
            <input
              type="time"
              value={workdayEnd}
              onChange={(e) => setWorkdayEnd(e.target.value)}
              required
              className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">
              Slot interval (min)
            </label>
            <input
              type="number"
              min={5}
              max={240}
              value={slotInterval}
              onChange={(e) => setSlotInterval(Number(e.target.value))}
              className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium">Open weekdays</label>
          <div className="mt-1 flex flex-wrap gap-3">
            {WEEKDAYS.map((day) => (
              <label key={day.value} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={openWeekdays.includes(day.value)}
                  onChange={() => toggleWeekday(day.value)}
                />
                {day.label}
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-3 border-t border-gray-200 pt-4">
        <h2 className="text-sm font-semibold text-gray-700">
          Link owner (optional)
        </h2>
        <p className="text-xs text-gray-500">
          If an account already exists for this email, it&rsquo;s linked
          directly as owner. Otherwise, Supabase sends them an invite
          email to set a password and log in — there&rsquo;s no self-serve
          signup page, so this is the only way to get them an account.
        </p>
        <div>
          <label className="block text-sm font-medium">Owner email</label>
          <input
            type="email"
            value={ownerEmail}
            onChange={(e) => setOwnerEmail(e.target.value)}
            placeholder="owner@clinic.com"
            className="mt-1 w-full rounded border border-gray-300 p-2 text-sm"
          />
        </div>
      </section>

      <button
        type="submit"
        disabled={submitting}
        className="rounded bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {submitting ? "Creating…" : "Create business"}
      </button>
    </form>
  );
}
