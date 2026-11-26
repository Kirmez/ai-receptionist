"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

/** Clears the needs-human label without changing AI/human mode. */
export default function MarkResolvedButton({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const t = useDictionary();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      const res = await fetch(`/api/conversations/${conversationId}/resolve`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Could not resolve");
      router.refresh();
    } catch (error) {
      console.error(error);
      alert(t.needsHuman.couldNotResolve);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="shrink-0 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-50 disabled:opacity-50">
      {loading ? t.needsHuman.resolving : t.needsHuman.markResolved}
    </button>
  );
}
