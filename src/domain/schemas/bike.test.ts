import { describe, expect, it } from "vitest";
import { fakeBike } from "@/domain/__fixtures__/catalog";
import { bikeSchema } from "@/domain/schemas";

describe("bikeSchema", () => {
  it("accepts the fake bike", () => {
    expect(bikeSchema.safeParse(fakeBike).success).toBe(true);
  });

  it("accepts unknown parts with or without a label, and empty constraints", () => {
    const bike = {
      id: "b",
      name: "Mystery bike",
      constraints: {},
      parts: { cassette: { unknown: true }, saddle: { unknown: true, label: "black saddle" } },
    };
    expect(bikeSchema.safeParse(bike).success).toBe(true);
  });

  it("rejects a part that is both matched and unknown", () => {
    const bike = { ...fakeBike, parts: { cassette: { componentId: "x", unknown: true } } };
    expect(bikeSchema.safeParse(bike).success).toBe(false);
  });

  it("rejects an unknown slot key", () => {
    const bike = { ...fakeBike, parts: { frame: { componentId: "x" } } };
    expect(bikeSchema.safeParse(bike).success).toBe(false);
  });

  it("rejects a non-positive frame weight and an unknown axle standard", () => {
    expect(bikeSchema.safeParse({ ...fakeBike, frameWeightGrams: 0 }).success).toBe(false);
    expect(
      bikeSchema.safeParse({ ...fakeBike, constraints: { rearAxle: "thru-12x999" } }).success,
    ).toBe(false);
  });
});
