const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

const DAY_LABELS: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
};

type WorkingHourRow = {
  weekday: number;
  is_open: boolean;
  start_time: string;
  end_time: string;
};

/**
 * Renders business_working_hours as a compact human-readable summary, e.g.
 * "Mon-Fri 11:00-19:00, Sat 11:00-14:00, Sun closed". Consecutive days with
 * identical hours are grouped into a range.
 */
export function formatWorkingHoursSummary(rows: WorkingHourRow[]): string {
  if (!rows.length) return "-";

  const byWeekday = new Map(rows.map((row) => [row.weekday, row]));
  const groups: { label: string; days: number[] }[] = [];

  for (const weekday of DAY_ORDER) {
    const row = byWeekday.get(weekday);
    const label =
      row && row.is_open ? `${row.start_time}-${row.end_time}` : "closed";

    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.label === label) {
      lastGroup.days.push(weekday);
    } else {
      groups.push({ label, days: [weekday] });
    }
  }

  return groups
    .map((group) => {
      const dayLabels = group.days.map((day) => DAY_LABELS[day]);
      const dayText =
        dayLabels.length > 1
          ? `${dayLabels[0]}-${dayLabels[dayLabels.length - 1]}`
          : dayLabels[0];

      return group.label === "closed"
        ? `${dayText} closed`
        : `${dayText} ${group.label}`;
    })
    .join(", ");
}
