import type { Dictionary } from "@/lib/i18n/dictionaries";
import { formatWaiting } from "@/lib/formatWaiting";

type ReasonKey = keyof Dictionary["needsHuman"]["reasons"];

function isReasonKey(reason: string | null, t: Dictionary): reason is ReasonKey {
  return reason !== null && Object.prototype.hasOwnProperty.call(t.needsHuman.reasons, reason);
}

type NeedsHumanBadgeProps = {
  reason: string | null;
  since: string | null;
  t: Dictionary;
};

/** "🔴 Needs human · Photo · 2 h" — shared by the conversations list and
 * the conversation page. Server-renderable (no hooks). */
export default function NeedsHumanBadge({ reason, since, t }: NeedsHumanBadgeProps) {
  const reasonLabel = isReasonKey(reason, t) ? t.needsHuman.reasons[reason] : null;

  return (
    <span className="inline-flex max-w-full shrink-0 flex-wrap items-center gap-x-1 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-800">
      <span aria-hidden="true">🔴</span>
      <span>{t.needsHuman.label}</span>
      {reasonLabel && <span>· {reasonLabel}</span>}
      {since && (
        <span className="font-medium text-red-700/80">· {formatWaiting(since)}</span>
      )}
    </span>
  );
}
