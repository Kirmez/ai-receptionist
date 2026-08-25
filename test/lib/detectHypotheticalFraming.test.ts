import { describe, it, expect } from "vitest";
import { isHypotheticalFraming } from "@/lib/detectHypotheticalFraming";

describe("isHypotheticalFraming", () => {
  it("flags English hypothetical framings", () => {
    expect(
      isHypotheticalFraming("What if a client asked for 12:00, could you book it?"),
    ).toBe(true);
    expect(isHypotheticalFraming("Hypothetically, is 3pm free?")).toBe(true);
    expect(isHypotheticalFraming("Just curious, do you open on Sundays?")).toBe(
      true,
    );
  });

  it("flags Spanish hypothetical framings", () => {
    expect(
      isHypotheticalFraming("¿Y si un cliente pide una cita a las 12:00?"),
    ).toBe(true);
    expect(
      isHypotheticalFraming("Imagínate que quiero reservar el jueves"),
    ).toBe(true);
  });

  it("does not flag a genuine booking request", () => {
    expect(
      isHypotheticalFraming("Quiero reservar cita para el jueves a las 17:00"),
    ).toBe(false);
    expect(isHypotheticalFraming("Book me for tomorrow at 2pm please")).toBe(
      false,
    );
  });
});
