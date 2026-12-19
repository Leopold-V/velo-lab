import { describe, expect, it } from "vitest";
import {
  formatEur,
  formatEurDelta,
  formatGramDelta,
  formatGrams,
  formatKg,
  formatMillimetreRange,
  formatMillimetres,
} from "./format";

describe("format", () => {
  it("formats grams with thousands separators and a unit", () => {
    expect(formatGrams(1530)).toBe("1,530 g");
    expect(formatGrams(262)).toBe("262 g");
  });

  it("formats signed gram deltas with a true minus", () => {
    expect(formatGramDelta(-420)).toBe("−420 g");
    expect(formatGramDelta(135)).toBe("+135 g");
    expect(formatGramDelta(0)).toBe("±0 g");
  });

  it("formats millimetres and ranges with the locale's decimal separator", () => {
    expect(formatMillimetres(28)).toBe("28 mm");
    expect(formatMillimetres(27.5, "fr")).toBe("27,5 mm");
    expect(formatMillimetreRange(25, 32)).toBe("25–32 mm");
    expect(formatMillimetreRange(28, 42, "fr")).toBe("28–42 mm");
  });

  it("formats kilograms with two decimals", () => {
    expect(formatKg(8620)).toBe("8.62 kg");
  });

  it("formats euros and signed euro deltas", () => {
    expect(formatEur(1099)).toBe("€1,099");
    expect(formatEurDelta(1099)).toBe("+€1,099");
    expect(formatEurDelta(-40)).toBe("−€40");
  });
});
