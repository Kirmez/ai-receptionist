"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type TakeoverPanelProps = {
  conversationId: string;
  initialAiEnabled: boolean;
};

export default function TakeoverPanel({
  conversationId,
  initialAiEnabled,
}: TakeoverPanelProps) {
  const router = useRouter();
  const [aiEnabled, setAiEnabled] = useState(initialAiEnabled);
  const [toggling, setToggling] = useState(false);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  async function handleToggle() {
    setToggling(true);

    try {
      const res = await fetch(`/api/conversations/${conversationId}/takeover`, {
        method: aiEnabled ? "POST" : "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not update takeover state");
      }

      setAiEnabled(!aiEnabled);
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Could not update takeover state.");
    } finally {
      setToggling(false);
    }
  }

  async function handleSend() {
    const trimmed = content.trim();
    if (!trimmed) return;

    setSending(true);

    try {
      const res = await fetch(`/api/conversations/${conversationId}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: trimmed }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not send reply");
      }

      setContent("");
      router.refresh();
    } catch (error) {
      console.error(error);
      alert("Could not send reply.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mb-6 space-y-3">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
          aiEnabled
            ? "border-green-200 bg-green-50 text-green-800"
            : "border-amber-200 bg-amber-50 text-amber-800"
        }`}
      >
        <span>
          {aiEnabled ? "🤖 AI is active" : "🧑 Human is in control"}
        </span>

        <button
          onClick={handleToggle}
          disabled={toggling}
          className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
            aiEnabled ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"
          }`}
        >
          {toggling
            ? "Updating..."
            : aiEnabled
              ? "Take over"
              : "Hand back to AI"}
        </button>
      </div>

      {!aiEnabled && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4">
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Type a manual reply to send to the patient..."
            rows={3}
            className="w-full resize-none rounded-lg border border-gray-300 p-3 text-sm text-black outline-none focus:border-black"
          />

          <div className="mt-2 flex justify-end">
            <button
              onClick={handleSend}
              disabled={sending || !content.trim()}
              className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
