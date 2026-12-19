import { describe, expect, it } from "vitest";
import {
  fakeBike,
  fakeBikeWithSystem,
  fakeCassette11,
  fakeCassette12,
  fakeCatalog,
  fakeRearDerailleur12Axs,
  fakeSaddleLight,
  fakeSaddleNoPrice,
  fakeWheelsetDisc,
  fakeWheelsetHookless,
  fakeWheelsetRim,
} from "@/domain/__fixtures__/catalog";
import type { Bike } from "@/domain/schemas";
import { computeBikeTotals, computeSwapDelta } from "./totals";

describe("computeBikeTotals", () => {
  it("sums weight and msrp of identified parts and flags unpriced ones", () => {
    const totals = computeBikeTotals(fakeBike, fakeCatalog);
    // Fake fixture weights: 1500+500+300+250+700+250+100+350+300+200
    expect(totals.weightGrams).toBe(4450);
    // Fake fixture msrps (the saddle has none): 1000+100+200+50+400+300+200+600+300
    expect(totals.valueEur).toBe(3150);
    expect(totals.identifiedCount).toBe(10);
    expect(totals.unidentifiedSlots).toEqual([]);
    expect(totals.unpricedSlots).toEqual(["saddle"]);
    expect(totals.includesFrameWeight).toBe(false);
  });

  it("adds the user-entered frame weight when present", () => {
    const totals = computeBikeTotals({ ...fakeBike, frameWeightGrams: 1000 }, fakeCatalog);
    expect(totals.weightGrams).toBe(5450);
    expect(totals.includesFrameWeight).toBe(true);
  });

  it("excludes unidentified and unmatched slots and lists them in slot order", () => {
    const bike: Bike = {
      ...fakeBike,
      parts: {
        saddle: { unknown: true, label: "black saddle" },
        cassette: { componentId: "not-in-catalog" },
        wheelset: { componentId: fakeWheelsetDisc.id },
      },
    };
    const totals = computeBikeTotals(bike, fakeCatalog);
    expect(totals.weightGrams).toBe(1500);
    expect(totals.valueEur).toBe(1000);
    expect(totals.identifiedCount).toBe(1);
    expect(totals.unidentifiedSlots).toEqual(["cassette", "saddle"]);
  });

  it("returns zeros for a bike with no parts", () => {
    expect(computeBikeTotals({ ...fakeBike, parts: {} }, fakeCatalog)).toEqual({
      weightGrams: 0,
      valueEur: 0,
      identifiedCount: 0,
      unidentifiedSlots: [],
      unpricedSlots: [],
      includesFrameWeight: false,
    });
  });
});

describe("computeBikeTotals with an integrated shift-brake system", () => {
  it("counts the system once and does not list the brakes as unidentified", () => {
    const withSystem = computeBikeTotals(fakeBikeWithSystem, fakeCatalog);
    expect(withSystem.unidentifiedSlots).not.toContain("brakes");
    expect(withSystem.unpricedSlots).not.toContain("brakes");
    const separate = computeBikeTotals(fakeBike, fakeCatalog);
    // Separate: shifters 350 + brakes 300 + FD 100 (+ RD 250). System: 750, no FD, AXS RD.
    const rdAxs = fakeRearDerailleur12Axs.weightGrams;
    expect(withSystem.weightGrams).toBe(separate.weightGrams - 350 - 300 - 100 - 250 + 750 + rdAxs);
  });
});

describe("computeSwapDelta", () => {
  it("computes a lighter, more expensive upgrade", () => {
    // Fake: 1500 g / 1000 € → 1300 g / 2000 €
    expect(computeSwapDelta(fakeWheelsetDisc, fakeWheelsetHookless)).toEqual({
      weightDeltaGrams: -200,
      priceDeltaEur: 1000,
      swapCostEur: 2000,
      eurPerGramSaved: 10,
    });
  });

  it("has no € per gram when the swap adds weight", () => {
    const delta = computeSwapDelta(fakeWheelsetDisc, fakeWheelsetRim);
    expect(delta.weightDeltaGrams).toBe(100);
    expect(delta.eurPerGramSaved).toBeNull();
  });

  it("has no € per gram when the weight is unchanged (no division by zero)", () => {
    const sameWeight = { ...fakeCassette12, id: "testbrand-cassette-same-weight" };
    const delta = computeSwapDelta(fakeCassette12, sameWeight);
    expect(delta.weightDeltaGrams).toBe(0);
    expect(delta.eurPerGramSaved).toBeNull();
  });

  it("handles a cheaper and lighter swap", () => {
    // Fake: 300 g / 200 € → 250 g / 90 €
    const delta = computeSwapDelta(fakeCassette12, fakeCassette11);
    expect(delta.weightDeltaGrams).toBe(-50);
    expect(delta.priceDeltaEur).toBe(-110);
    expect(delta.eurPerGramSaved).toBe(1.8);
  });

  it("leaves price fields null when an msrp is missing", () => {
    expect(computeSwapDelta(fakeSaddleLight, fakeSaddleNoPrice)).toEqual({
      weightDeltaGrams: 50,
      priceDeltaEur: null,
      swapCostEur: null,
      eurPerGramSaved: null,
    });
    const delta = computeSwapDelta(fakeSaddleNoPrice, fakeSaddleLight);
    expect(delta.swapCostEur).toBe(150);
    expect(delta.priceDeltaEur).toBeNull();
    expect(delta.eurPerGramSaved).toBe(3);
  });

  it("only knows the swap cost when the current part is unknown", () => {
    expect(computeSwapDelta(undefined, fakeSaddleLight)).toEqual({
      weightDeltaGrams: null,
      priceDeltaEur: null,
      swapCostEur: 150,
      eurPerGramSaved: null,
    });
  });

  it("avoids floating-point noise and negative zero", () => {
    const a = { ...fakeSaddleLight, weightGrams: 0.3, msrpEur: 0.3 };
    const b = { ...fakeSaddleLight, weightGrams: 0.1, msrpEur: 0.1 };
    const delta = computeSwapDelta(a, b);
    expect(delta.weightDeltaGrams).toBe(-0.2);
    expect(delta.priceDeltaEur).toBe(-0.2);
    expect(Object.is(computeSwapDelta(b, b).weightDeltaGrams, -0)).toBe(false);
  });
});
