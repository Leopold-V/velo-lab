import { describe, expect, it } from "vitest";
import { checkSwap } from "@/domain/compatibility";
import { DEMO_BIKE } from "@/domain/demo-bike";
import type { Bike, Component, Slot } from "@/domain/schemas";
import { getCatalog } from "@/lib/catalog";

/**
 * How often the real catalog leaves a swap check "unknown" (docs/research/catalog-*.md). Swap
 * explanations fall back to "le catalogue ne précise pas…" for each unknown rule result, so these
 * tests guard the optional specs (rotor mount, tire range, hookless) that make them definite.
 */
const catalog = getCatalog();

const candidates = (slot: Slot): Component[] => catalog.filter((c) => c.slot === slot);

/** Unknown rule results per reason code when swapping every catalog part of `slot` onto `bike`. */
function unknownCodes(bike: Bike, slot: Slot): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const candidate of candidates(slot)) {
    for (const result of checkSwap(bike, catalog, slot, candidate).results) {
      if (result.status === "unknown") counts[result.code] = (counts[result.code] ?? 0) + 1;
    }
  }
  return counts;
}

const withParts = (parts: Partial<Bike["parts"]>): Bike => ({
  ...DEMO_BIKE,
  parts: { ...DEMO_BIKE.parts, ...parts },
});

// The demo bike has a SRAM HRD shift-brake system, whose brakes take precedence over the brakes
// slot (SPEC §7). Brake swaps are checked on the same bike with separate, unidentified levers.
const separateLevers = withParts({ shifters: { unknown: true } });

describe("swap checks on the real catalog", () => {
  it("every disc brake swap on the demo bike with separate levers (Center Lock Zipp 303 S) has a known rotor mount", () => {
    const discBrakes = candidates("brakes").filter(
      (c) => c.slot === "brakes" && c.specs.brakeType === "disc",
    );
    expect(discBrakes.length).toBeGreaterThan(0);
    for (const brake of discBrakes) {
      const rotor = checkSwap(separateLevers, catalog, "brakes", brake).results.find(
        (r) => r.rule === "rotor-mount",
      );
      expect(rotor?.code, brake.id).toBe("rotor-mount-match");
    }
    expect(unknownCodes(separateLevers, "brakes")).toEqual({});
  });

  it("with Shimano brakes, a wheel swap's rotor mount is unknown only when the wheel lacks one", () => {
    const bike = withParts({
      shifters: { unknown: true },
      brakes: { componentId: "shimano-br-r8170" },
    });
    for (const wheel of candidates("wheelset")) {
      if (wheel.slot !== "wheelset" || wheel.specs.brakeType !== "disc") continue;
      const rotor = checkSwap(bike, catalog, "wheelset", wheel).results.find(
        (r) => r.rule === "rotor-mount",
      );
      const expected =
        wheel.specs.rotorMount === undefined ? "rotor-mount-unknown" : "rotor-mount-match";
      expect(rotor?.code, wheel.id).toBe(expected);
    }
  });

  it("tire swaps on a Shimano Ultegra C50 wheelset never lack the rim's tire range", () => {
    const bike = withParts({ wheelset: { componentId: "shimano-wh-r8170-c50-tl" } });
    const codes = unknownCodes(bike, "tires");
    expect(codes["tire-rim-range-unknown"]).toBeUndefined();
    expect(codes["rim-hookless-unknown"]).toBeUndefined();
  });
});
