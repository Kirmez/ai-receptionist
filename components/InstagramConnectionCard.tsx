"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

type StatusMessage = {
  type: "success" | "error";
  text: string;
};

type InstagramConnectionCardProps = {
  connected: boolean;
  username: string | null;
  statusMessage: StatusMessage | null;
};

export default function InstagramConnectionCard({
  connected,
  username,
  statusMessage,
}: InstagramConnectionCardProps) {
  const router = useRouter();
  const t = useDictionary();
  const [disconnecting, setDisconnecting] = useState(false);

  async function handleDisconnect() {
    if (!confirm(t.instagram.confirmDisconnect)) {
      return;
    }

    setDisconnecting(true);

    try {
      const res = await fetch("/api/instagram/disconnect", {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not disconnect Instagram");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.instagram.disconnectError);
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div>
      <p className="text-sm text-gray-600">{t.instagram.description}</p>

      {statusMessage && (
        <p
          className={`mt-4 rounded-xl px-3 py-2 text-sm ${
            statusMessage.type === "success"
              ? "bg-green-50 text-green-700"
              : "bg-red-50 text-red-700"
          }`}>
          {statusMessage.text}
        </p>
      )}

      <div className="mt-4">
        {connected ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold">
                ✓
              </span>
              {t.instagram.connectedAs(username || "instagram_account")}
            </span>
            <button
              type="button"
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-black disabled:cursor-not-allowed disabled:text-gray-400">
              {disconnecting ? t.instagram.disconnecting : t.instagram.disconnect}
            </button>
          </div>
        ) : (
          <a
            href="/api/instagram/connect"
            className="inline-block rounded-xl bg-black px-4 py-2 text-sm font-medium text-white">
            {t.instagram.connect}
          </a>
        )}
      </div>
    </div>
  );
}
