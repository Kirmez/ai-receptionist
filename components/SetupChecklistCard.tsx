"use client";

import { useState } from "react";
import { useDictionary } from "@/lib/i18n/LocaleContext";

export type ChecklistItem = {
  key: string;
  label: string;
  done: boolean;
  /** DOM id of the SettingsAccordionSection this item belongs to — clicking
   * an incomplete item expands that section and scrolls to it. */
  sectionId: string;
};

type SetupChecklistCardProps = {
  businessId: string;
  items: ChecklistItem[];
};

/**
 * Finds the target section (rendered by SettingsAccordionSection, which
 * manages its own open/closed state internally), expands it by clicking
 * its toggle button if it's currently collapsed, then scrolls it into
 * view. Pure DOM interaction — not React state — so this works without
 * any change to how SettingsAccordionSection manages itself.
 */
function jumpToSection(sectionId: string) {
  const section = document.getElementById(sectionId);
  if (!section) return;

  const toggleButton = section.querySelector<HTMLButtonElement>(
    'button[aria-expanded="false"]',
  );

  if (toggleButton) {
    toggleButton.click();
    // SettingsAccordionSection's expand is a 300ms CSS grid-rows
    // transition — scrolling immediately targets the section's
    // still-collapsed height, landing mid-section once it finishes
    // growing. Waiting it out first lands at the actual top.
    window.setTimeout(() => {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 320);
  } else {
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export default function SetupChecklistCard({
  businessId,
  items,
}: SetupChecklistCardProps) {
  const t = useDictionary();
  const storageKey = `setup_checklist_dismissed_${businessId}`;

  const [dismissed, setDismissed] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(storageKey) === "1";
  });

  const allComplete = items.every((item) => item.done);

  if (allComplete && dismissed) {
    return null;
  }

  function handleDismiss() {
    window.localStorage.setItem(storageKey, "1");
    setDismissed(true);
  }

  return (
    <div className="mb-4 rounded-2xl border border-pine/10 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-pine sm:text-lg">
            {t.setupChecklist.heading}
          </h2>
          {!allComplete && (
            <p className="mt-0.5 text-xs text-pine/60 sm:text-sm">
              {t.setupChecklist.description}
            </p>
          )}
        </div>
        {allComplete && (
          <button
            type="button"
            onClick={handleDismiss}
            className="shrink-0 text-xs font-medium text-pine/50 underline hover:text-pine"
          >
            {t.setupChecklist.dismiss}
          </button>
        )}
      </div>

      {allComplete ? (
        <p className="mt-3 text-sm font-medium text-green-700">
          {t.setupChecklist.allCompleteMessage}
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {items.map((item) => (
            <li key={item.key}>
              {item.done ? (
                <span className="flex items-center gap-2 text-sm text-pine/40 line-through">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-700 no-underline">
                    ✓
                  </span>
                  {item.label}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => jumpToSection(item.sectionId)}
                  className="flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left text-sm text-pine transition hover:bg-pine/5"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs text-gray-400">
                    –
                  </span>
                  <span className="flex-1">{item.label}</span>
                  <span aria-hidden="true" className="text-pine/40">
                    →
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
