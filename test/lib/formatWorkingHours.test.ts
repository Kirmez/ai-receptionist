import { describe, it, expect } from "vitest";
import { formatWorkingHoursSummary } from "@/lib/formatWorkingHours";

describe("formatWorkingHoursSummary", () => {
  it("returns a dash when there are no rows", () => {
    expect(formatWorkingHoursSummary([])).toBe("-");
  });

  it("groups consecutive identical days into a range", () => {
    const rows = [
      { weekday: 1, is_open: true, start_time: "11:00", end_time: "19:00" },
      { weekday: 2, is_open: true, start_time: "11:00", end_time: "19:00" },
      { weekday: 3, is_open: true, start_time: "11:00", end_time: "19:00" },
      { weekday: 4, is_open: true, start_time: "11:00", end_time: "19:00" },
      { weekday: 5, is_open: true, start_time: "11:00", end_time: "19:00" },
      { weekday: 6, is_open: true, start_time: "11:00", end_time: "14:00" },
      { weekday: 0, is_open: false, start_time: "", end_time: "" },
    ];

    expect(formatWorkingHoursSummary(rows)).toBe(
      "Mon-Fri 11:00-19:00, Sat 11:00-14:00, Sun closed",
    );
  });

  it("keeps non-consecutive matching days as separate groups", () => {
    const openMonWed = { is_open: true, start_time: "10:00", end_time: "18:00" };
    const closed = { is_open: false, start_time: "", end_time: "" };
    const rows = [
      { weekday: 1, ...openMonWed },
      { weekday: 2, ...closed },
      { weekday: 3, ...openMonWed },
      { weekday: 4, ...closed },
      { weekday: 5, ...closed },
      { weekday: 6, ...closed },
      { weekday: 0, ...closed },
    ];

    // Mon and Wed happen to share the same hours but Tue breaks the run —
    // they must NOT be collapsed into a false "Mon-Wed" range.
    expect(formatWorkingHoursSummary(rows)).toBe(
      "Mon 10:00-18:00, Tue closed, Wed 10:00-18:00, Thu-Sun closed",
    );
  });

  it("treats a missing weekday row as closed", () => {
    const rows = [
      { weekday: 1, is_open: true, start_time: "10:00", end_time: "18:00" },
    ];

    const result = formatWorkingHoursSummary(rows);
    expect(result).toContain("Mon 10:00-18:00");
    expect(result).toContain("closed");
  });
});
