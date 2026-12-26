"use client";

import { openDemoChat } from "@/lib/openDemoChat";

/** Opens the demo chat; with `question`, also sends it as the first message. */
export default function TryDemoButton({
  question,
  className,
  children,
}: {
  question?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={() => openDemoChat(question)} className={className}>
      {children}
    </button>
  );
}
