"use client";

import { openDemoChat } from "@/lib/openDemoChat";

/** Opens the demo chat; with `question`, also sends it as the first message. */
export default function TryDemoButton({
  question,
  label,
  className,
  children,
}: {
  question?: string;
  /** For buttons that only show an icon. */
  label?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={() => openDemoChat(question)} aria-label={label} title={label} className={className}>
      {children}
    </button>
  );
}
