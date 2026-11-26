"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type PhotoHandoffSettingsFormProps = {
  businessId: string;
  photoHandoffEnabled: boolean;
  photoHandoffMessage: string | null;
};

export default function PhotoHandoffSettingsForm({
  businessId,
  photoHandoffEnabled,
  photoHandoffMessage,
}: PhotoHandoffSettingsFormProps) {
  const router = useRouter();
  const t = useDictionary();

  const [enabled, setEnabled] = useState(photoHandoffEnabled);
  const [message, setMessage] = useState(photoHandoffMessage || "");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`/api/business/${businessId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photo_handoff_enabled: enabled,
          photo_handoff_message: message,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not save");
      }

      router.refresh();
      alert(t.photoHandoff.savedAlert);
    } catch (error) {
      console.error(error);
      alert(t.photoHandoff.saveErrorAlert);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
          className="mt-0.5 h-4 w-4"
        />
        <span>
          <span className="font-medium">{t.photoHandoff.enabledLabel}</span>
          <span className="mt-0.5 block text-xs text-gray-500">
            {t.photoHandoff.enabledHelp}
          </span>
        </span>
      </label>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">{t.photoHandoff.messageLabel}</span>
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={1000}
          rows={4}
          placeholder={t.photoHandoff.messagePlaceholder}
          className="rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-black"
        />
        <span className="text-xs text-gray-500">{t.photoHandoff.messageHelp}</span>
      </label>

      <button
        type="submit"
        disabled={loading}
        className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-gray-400">
        {loading ? t.common.saving : t.photoHandoff.save}
      </button>
    </form>
  );
}
