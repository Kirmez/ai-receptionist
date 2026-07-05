"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type ConversationStatus = "open" | "handled" | "closed";

type ConversationStatusSelectProps = {
  conversationId: string;
  currentStatus: ConversationStatus;
};

const STATUSES: ConversationStatus[] = ["open", "handled", "closed"];

export default function ConversationStatusSelect({
  conversationId,
  currentStatus,
}: ConversationStatusSelectProps) {
  const router = useRouter();
  const [status, setStatus] = useState<ConversationStatus>(currentStatus);
  const [loading, setLoading] = useState(false);

  async function handleChange(nextStatus: ConversationStatus) {
    setStatus(nextStatus);
    setLoading(true);

    try {
      const res = await fetch(
        `/api/conversations/${conversationId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: nextStatus,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Could not update status");
      }

      router.refresh();
    } catch (error) {
      console.error(error);
      setStatus(currentStatus);
      alert("Could not update conversation status.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <select
      value={status}
      disabled={loading}
      onChange={(event) =>
        handleChange(event.target.value as ConversationStatus)
      }
      className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-black outline-none focus:border-black disabled:bg-gray-100"
    >
      {STATUSES.map((item) => (
        <option key={item} value={item}>
          {item}
        </option>
      ))}
    </select>
  );
}