"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";

type SettingsAccordionSectionProps = {
  title: string;
  /** Short muted preview of the section's current values, shown only while
   * collapsed (e.g. "Mon-Fri 10:00-20:00") — lets people check at a glance
   * without opening it. Omit if there's nothing meaningful to preview. */
  subtitle?: string | null;
  defaultOpen?: boolean;
  /** Stable DOM id so the Setup Checklist can jump straight to this
   * section (find it, expand it, scroll it into view) — see
   * components/SetupChecklistCard.tsx. Purely additive: sections without
   * one behave exactly as before. */
  id?: string;
  children: React.ReactNode;
};

export default function SettingsAccordionSection({
  title,
  subtitle,
  defaultOpen = false,
  id,
  children,
}: SettingsAccordionSectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = useId();

  return (
    <section
      id={id}
      className="mt-4 overflow-hidden rounded-2xl border border-pine/10 bg-white shadow-sm first:mt-0 scroll-mt-4"
    >
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-controls={contentId}
        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left sm:px-6"
      >
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-pine sm:text-lg">
            {title}
          </h2>
          {subtitle && !open && (
            <p className="mt-0.5 truncate text-xs text-pine/60">{subtitle}</p>
          )}
        </div>

        <ChevronDown
          aria-hidden="true"
          className={`h-5 w-5 shrink-0 text-pine/50 transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        id={contentId}
        className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-6 sm:px-6">{children}</div>
        </div>
      </div>
    </section>
  );
}
