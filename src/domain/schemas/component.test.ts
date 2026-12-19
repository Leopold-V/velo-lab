import { describe, expect, it } from "vitest";
import { fakeCassette12, fakeCatalog, fakeWheelsetDisc } from "@/domain/__fixtures__/catalog";
import { catalogSchema, componentSchema, isComponentOf } from "@/domain/schemas";

describe("componentSchema", () => {
  it("accepts every fake fixture component", () => {
    expect(catalogSchema.safeParse(fakeCatalog).success).toBe(true);
  });

  it("parses slot-specific specs through the discriminated union", () => {
    const parsed = componentSchema.parse(fakeCassette12);
    expect(parsed.slot).toBe("cassette");
    if (parsed.slot === "cassette") expect(parsed.specs.mount).toBe("shimano-hg-l2-12");
  });

  it("rejects a component without sources", () => {
    expect(componentSchema.safeParse({ ...fakeCassette12, sources: [] }).success).toBe(false);
  });

  it("rejects a source without a valid URL or ISO date", () => {
    const badUrl = { ...fakeCassette12, sources: [{ url: "nope", retrievedAt: "2026-12-19" }] };
    const badDate = {
      ...fakeCassette12,
      sources: [{ url: "https://example.com", retrievedAt: "19/12/2026" }],
    };
    expect(componentSchema.safeParse(badUrl).success).toBe(false);
    expect(componentSchema.safeParse(badDate).success).toBe(false);
  });

  it("accepts an ISO date-time as retrievedAt", () => {
    const withDateTime = {
      ...fakeCassette12,
      sources: [{ url: "https://example.com", retrievedAt: "2026-12-19T10:00:00Z" }],
    };
    expect(componentSchema.safeParse(withDateTime).success).toBe(true);
  });

  it.each([0, -10, Number.POSITIVE_INFINITY])("rejects weightGrams = %s", (weightGrams) => {
    expect(componentSchema.safeParse({ ...fakeCassette12, weightGrams }).success).toBe(false);
  });

  it("rejects specs that belong to another slot", () => {
    expect(
      componentSchema.safeParse({ ...fakeCassette12, specs: fakeWheelsetDisc.specs }).success,
    ).toBe(false);
  });

  it("rejects an unknown slot and a non-slug id", () => {
    expect(componentSchema.safeParse({ ...fakeCassette12, slot: "frame" }).success).toBe(false);
    expect(componentSchema.safeParse({ ...fakeCassette12, id: "Not A Slug" }).success).toBe(false);
  });

  it("rejects a rotor mount on a rim-brake wheelset", () => {
    const rimWithRotor = {
      ...fakeWheelsetDisc,
      specs: { ...fakeWheelsetDisc.specs, brakeType: "rim" },
    };
    expect(componentSchema.safeParse(rimWithRotor).success).toBe(false);
  });

  it("rejects an inverted recommended tire range", () => {
    const inverted = {
      ...fakeWheelsetDisc,
      specs: { ...fakeWheelsetDisc.specs, recommendedTireWidthMm: { minMm: 32, maxMm: 25 } },
    };
    expect(componentSchema.safeParse(inverted).success).toBe(false);
  });

  it("rejects a cassette whose largest cog is not larger than its smallest", () => {
    const bad = { ...fakeCassette12, specs: { ...fakeCassette12.specs, largestCog: 11 } };
    expect(componentSchema.safeParse(bad).success).toBe(false);
  });
});

describe("catalogSchema", () => {
  it("rejects duplicate ids", () => {
    const result = catalogSchema.safeParse([fakeCassette12, fakeCassette12]);
    expect(result.success).toBe(false);
  });
});

describe("isComponentOf", () => {
  it("narrows by slot", () => {
    expect(isComponentOf(fakeCassette12, "cassette")).toBe(true);
    expect(isComponentOf(fakeCassette12, "wheelset")).toBe(false);
  });
});
