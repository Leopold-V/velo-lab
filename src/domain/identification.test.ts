import { describe, expect, it } from "vitest";
import {
  identificationResponseSchema,
  identificationSchema,
  slotSchema,
} from "@/domain/identification";

const cassette = {
  slot: "cassette",
  brand: "Shimano",
  model: "Ultegra R8100",
  modelCode: "CS-R8100",
  speeds: 12,
  confidence: "high",
  evidence: "'CS-R8100' engraved on the largest cog",
};

describe("identificationSchema", () => {
  it("accepts a complete identification", () => {
    expect(identificationSchema.parse(cassette)).toEqual(cassette);
  });

  it("accepts nulls when the model is unsure", () => {
    const unsure = {
      slot: "saddle",
      brand: null,
      model: null,
      modelCode: null,
      speeds: null,
      confidence: "low",
      evidence: "Saddle visible but no logo readable",
    };
    expect(identificationSchema.parse(unsure)).toEqual(unsure);
  });

  it("trims text and turns empty strings into null", () => {
    const parsed = identificationSchema.parse({ ...cassette, brand: "  Shimano ", modelCode: " " });
    expect(parsed.brand).toBe("Shimano");
    expect(parsed.modelCode).toBeNull();
  });

  it("rejects an unknown slot", () => {
    expect(identificationSchema.safeParse({ ...cassette, slot: "frame" }).success).toBe(false);
  });

  it("rejects an unknown confidence level", () => {
    expect(identificationSchema.safeParse({ ...cassette, confidence: "sure" }).success).toBe(false);
  });

  it("rejects missing fields (they must be explicit nulls)", () => {
    const withoutCode: Record<string, unknown> = { ...cassette };
    delete withoutCode.modelCode;
    expect(identificationSchema.safeParse(withoutCode).success).toBe(false);
  });

  it("rejects impossible speed counts", () => {
    expect(identificationSchema.safeParse({ ...cassette, speeds: 0 }).success).toBe(false);
    expect(identificationSchema.safeParse({ ...cassette, speeds: 11.5 }).success).toBe(false);
    expect(identificationSchema.safeParse({ ...cassette, speeds: 30 }).success).toBe(false);
  });
});

describe("identificationResponseSchema", () => {
  it("accepts an empty list", () => {
    expect(identificationResponseSchema.parse({ identifications: [] })).toEqual({
      identifications: [],
      markings: [],
    });
  });

  it("accepts one identification per slot", () => {
    const chain = { ...cassette, slot: "chain", modelCode: "CN-M8100" };
    expect(
      identificationResponseSchema.parse({ identifications: [cassette, chain] }).identifications,
    ).toHaveLength(2);
  });

  it("rejects the same slot twice", () => {
    expect(
      identificationResponseSchema.safeParse({ identifications: [cassette, cassette] }).success,
    ).toBe(false);
  });

  it("ignores entries without a slot of ours and keeps the others", () => {
    const parsed = identificationResponseSchema.parse({
      markings: ["CANYON (down tube)"],
      identifications: [{ ...cassette, slot: "frame" }, cassette],
    });
    expect(parsed.identifications.map((item) => item.slot)).toEqual([cassette.slot]);
  });

  it("still rejects an answer made only of unknown slots, or with a broken known slot", () => {
    const onlyFrame = { identifications: [{ ...cassette, slot: "frame" }] };
    expect(identificationResponseSchema.safeParse(onlyFrame).success).toBe(false);
    const broken = { identifications: [{ slot: cassette.slot }, cassette] };
    expect(identificationResponseSchema.safeParse(broken).success).toBe(false);
  });

  it("keeps the markings, and never rejects an answer because of them", () => {
    const parse = (markings: unknown) =>
      identificationResponseSchema.parse({ identifications: [], markings }).markings;
    expect(parse(["CANYON (down tube)"])).toEqual(["CANYON (down tube)"]);
    expect(parse("CANYON")).toEqual([]);
    expect(parse(Array.from({ length: 90 }, () => "x"))).toHaveLength(40);
  });

  it("wraps a bare array", () => {
    expect(identificationResponseSchema.parse([cassette]).identifications).toHaveLength(1);
  });

  it("rejects an object without the identifications key", () => {
    expect(identificationResponseSchema.safeParse({ items: [cassette] }).success).toBe(false);
  });
});

describe("slotSchema", () => {
  it("lists the 14 slots of the spec", () => {
    expect(slotSchema.options).toHaveLength(14);
  });
});
