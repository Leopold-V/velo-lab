import { describe, expect, it } from "vitest";
import {
  catalogBrands,
  compareParts,
  filterCatalog,
  resolveCompareParts,
  specEntries,
} from "./catalog-browse";
import type { Component } from "./schemas";

const source = [{ url: "https://example.com", retrievedAt: "2026-12-19", note: "weight" }];

const wheel = (id: string, brand: string, weightGrams: number, msrpEur?: number): Component => ({
  id,
  slot: "wheelset",
  brand,
  model: id,
  weightGrams,
  msrpEur,
  specs: {
    brakeType: "disc",
    frontAxle: "thru-12x100",
    rearAxle: "thru-12x142",
    freehubBodies: ["sram-xdr"],
  },
  sources: source,
});

const cassette: Component = {
  id: "sram-xg-1270",
  slot: "cassette",
  brand: "SRAM",
  model: "Force XG-1270 10-30",
  weightGrams: 250,
  specs: { speeds: 12, mount: "sram-xdr", smallestCog: 10, largestCog: 30 },
  sources: source,
};

const catalog: Component[] = [
  wheel("zipp-303-s", "Zipp", 1530, 999),
  wheel("hunt-44", "HUNT", 1480, 1099),
  wheel("mavic-ksyrium", "Mavic", 1650),
  cassette,
];

describe("filterCatalog", () => {
  it("filters by slot, category and brand", () => {
    expect(filterCatalog(catalog, { slot: "wheelset" })).toHaveLength(3);
    expect(filterCatalog(catalog, { category: "drivetrain" }).map((c) => c.id)).toEqual([
      "sram-xg-1270",
    ]);
    expect(filterCatalog(catalog, { brand: "Zipp" }).map((c) => c.id)).toEqual(["zipp-303-s"]);
  });

  it("searches with matching normalisation (compact codes, accents, prefixes)", () => {
    expect(filterCatalog(catalog, { query: "xg1270" }).map((c) => c.id)).toEqual(["sram-xg-1270"]);
    expect(filterCatalog(catalog, { query: "zip" }).map((c) => c.id)).toEqual(["zipp-303-s"]);
    expect(filterCatalog(catalog, { query: "shimano" })).toEqual([]);
  });

  it("sorts by weight and price, unpriced last when cheapest", () => {
    expect(filterCatalog(catalog, { slot: "wheelset" }).map((c) => c.id)).toEqual([
      "hunt-44",
      "zipp-303-s",
      "mavic-ksyrium",
    ]);
    expect(filterCatalog(catalog, { slot: "wheelset", sort: "cheapest" }).map((c) => c.id)).toEqual(
      ["zipp-303-s", "hunt-44", "mavic-ksyrium"],
    );
  });

  it("lists brands sorted", () => {
    expect(catalogBrands(catalog)).toEqual(["HUNT", "Mavic", "SRAM", "Zipp"]);
  });
});

describe("resolveCompareParts", () => {
  it("keeps known same-slot ids, deduped, max 3", () => {
    const parts = resolveCompareParts(
      catalog,
      "zipp-303-s,hunt-44,zipp-303-s,sram-xg-1270,unknown",
    );
    expect(parts.map((c) => c.id)).toEqual(["zipp-303-s", "hunt-44"]);
    expect(resolveCompareParts(catalog, null)).toEqual([]);
  });
});

describe("compareParts", () => {
  it("computes €/g vs the heaviest only when both prices exist", () => {
    const rows = compareParts([catalog[0]!, catalog[1]!, catalog[2]!]);
    // Heaviest is Mavic (1650 g) but unpriced → no €/g anywhere.
    expect(rows.every((row) => row.eurPerGramVsHeaviest === null)).toBe(true);
    expect(rows.find((row) => row.component.id === "hunt-44")?.isLightest).toBe(true);
    expect(rows.find((row) => row.component.id === "zipp-303-s")?.isCheapest).toBe(true);
  });

  it("highlights the best €/g against the heaviest priced part", () => {
    const rows = compareParts([catalog[0]!, catalog[1]!]);
    const hunt = rows.find((row) => row.component.id === "hunt-44");
    expect(hunt?.eurPerGramVsHeaviest).toBeCloseTo((1099 - 999) / (1530 - 1480));
    expect(hunt?.isBestPerGram).toBe(true);
  });
});

describe("specEntries", () => {
  it("flattens specs in order", () => {
    expect(specEntries(cassette)).toContainEqual({ key: "mount", value: "sram-xdr" });
    expect(specEntries(catalog[0]!)).toContainEqual({ key: "freehubBodies", value: "sram-xdr" });
  });
});
