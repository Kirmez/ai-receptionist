"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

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
  const [disconnecting, setDisconnecting] = useState(false);

  async function handleDisconnect() {
    if (
      !confirm(
        "Disconnect Instagram? The AI receptionist will stop replying to Instagram DMs until you reconnect.",
      )
    ) {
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
      alert("Could not disconnect Instagram.");
    } finally {
      setDisconnecting(false);
    }
  }

  return (
    <div className="max-w-2xl rounded-2xl border border-gray-200 bg-white p-6">
      <h2 className="text-lg font-semibold">Instagram</h2>
      <p className="mt-1 text-sm text-gray-600">
        Connect your Instagram Business account so the AI receptionist can
        reply to Instagram DMs.
      </p>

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
            <span className="rounded-xl bg-gray-100 px-3 py-2 text-sm">
              Connected as{" "}
              <span className="font-medium">
                @{username || "instagram_account"}
              </span>
            </span>
            <button
              type="button"
              onClick={handleDisconnect}
              disabled={disconnecting}
              className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-black disabled:cursor-not-allowed disabled:text-gray-400">
              {disconnecting ? "Disconnecting..." : "Disconnect"}
            </button>
          </div>
        ) : (
          <a
            href="/api/instagram/connect"
            className="inline-block rounded-xl bg-black px-4 py-2 text-sm font-medium text-white">
            Connect Instagram
          </a>
        )}
      </div>
    </div>
  );
}
