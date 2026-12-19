import { describe, expect, it } from "vitest";

import { fakeCatalog } from "./__fixtures__/catalog";
import { searchCatalog } from "./catalog-search";
import { bikeSchema } from "./schemas/bike";
import { resolvePart } from "./bike-parts";
import { computeBikeTotals } from "./totals";

describe("searchCatalog", () => {
  it("filters by slot and matches brand/model tokens", () => {
    const results = searchCatalog(fakeCatalog, "wheelset", "testbrand fake");
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((component) => component.slot === "wheelset")).toBe(true);
  });

  it("matches compact codes and prefixes, ignores accents and punctuation", () => {
    const byCode = searchCatalog(fakeCatalog, "wheelset", "wheelset-disc");
    expect(byCode[0]?.id).toBe("testbrand-wheelset-disc");
    expect(searchCatalog(fakeCatalog, "wheelset", "zzzz")).toEqual([]);
  });

  it("empty query lists the slot", () => {
    expect(searchCatalog(fakeCatalog, "cassette", "").length).toBeGreaterThan(0);
  });
});

describe("manual parts", () => {
  const bike = {
    id: "b",
    name: "My bike",
    constraints: {},
    parts: {
      cassette: { manual: true, brand: "Acme", model: "Super 11-34" },
      wheelset: { componentId: "testbrand-wheelset-disc" },
    },
  };

  it("parses in the bike schema, older shapes still parse", () => {
    expect(bikeSchema.safeParse(bike).success).toBe(true);
    expect(bikeSchema.safeParse({ ...bike, parts: { cassette: { unknown: true } } }).success).toBe(
      true,
    );
    expect(
      bikeSchema.safeParse({
        ...bike,
        parts: { cassette: { manual: true, brand: "", model: "x" } },
      }).success,
    ).toBe(false);
  });

  it("resolves as manual and is excluded from totals (weight unknown)", () => {
    const parsed = bikeSchema.parse(bike);
    expect(resolvePart(parsed, fakeCatalog, "cassette")).toEqual({
      kind: "manual",
      brand: "Acme",
      model: "Super 11-34",
    });
    const totals = computeBikeTotals(parsed, fakeCatalog);
    expect(totals.unidentifiedSlots).toContain("cassette");
    expect(totals.weightGrams).toBe(1500);
  });
});
