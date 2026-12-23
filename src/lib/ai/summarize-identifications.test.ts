import { describe, expect, it } from "vitest";
import type { Identification } from "@/domain/identification";
import { summarizeIdentifications } from "./summarize-identifications";

function item(overrides: Partial<Identification>): Identification {
  return {
    slot: "rearDerailleur",
    brand: null,
    model: null,
    modelCode: null,
    speeds: null,
    confidence: "low",
    position: { x: 0.4, y: 0.7 },
    evidence: "seen next to the washing machine",
    ...overrides,
  } as Identification;
}

describe("summarizeIdentifications", () => {
  it("lists slot, name and confidence", () => {
    expect(
      summarizeIdentifications([
        item({ brand: "SRAM", model: "Rival AXS", confidence: "medium" }),
        item({ slot: "tires", brand: "Schwalbe", model: "One", confidence: "high" }),
      ]),
    ).toBe("rearDerailleur=SRAM Rival AXS(medium); tires=Schwalbe One(high)");
  });

  it("marks parts with no name and never includes evidence or positions", () => {
    const line = summarizeIdentifications([item({})]);
    expect(line).toBe("rearDerailleur=?(low)");
    expect(line).not.toContain("washing");
    expect(line).not.toContain("0.4");
  });

  it("handles an empty answer", () => {
    expect(summarizeIdentifications([])).toBe("none");
  });
});
