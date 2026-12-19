import { describe, expect, it } from "vitest";

import type { Identification } from "@/domain/identification";
import { compactForm, matchIdentification, normalizeTokens } from "@/domain/matching";
import type { Component } from "@/domain/schemas";

const source = [{ url: "https://example.com/part", retrievedAt: "2026-12-19" }];

function cassette(id: string, model: string, modelCode: string, largestCog: number): Component {
  return {
    id,
    slot: "cassette",
    brand: "SRAM",
    model,
    modelCode,
    weightGrams: 300,
    specs: { speeds: 12, mount: "sram-xdr", smallestCog: 10, largestCog },
    sources: source,
  };
}

const force1030 = cassette(
  "sram-force-xg-1270-10-30",
  "Force XG-1270 Cassette 10-30T",
  "CS-XG-1270-E1",
  30,
);
const force1036 = cassette(
  "sram-force-xg-1270-10-36",
  "Force XG-1270 Cassette 10-36T",
  "CS-XG-1270-E1",
  36,
);
const rival1030 = cassette(
  "sram-rival-xg-1250-10-30",
  "Rival XG-1250 Cassette 10-30T",
  "CS-XG-1250-D1",
  30,
);

const wheelset: Component = {
  id: "zipp-303-s",
  slot: "wheelset",
  brand: "Zipp",
  model: "303 S Tubeless Disc",
  modelCode: "WH-303-STLD-A1",
  weightGrams: 1500,
  specs: {
    brakeType: "disc",
    frontAxle: "thru-12x100",
    rearAxle: "thru-12x142",
    freehubBodies: ["sram-xdr"],
  },
  sources: source,
};

function identification(partial: Partial<Identification>): Identification {
  return {
    slot: "cassette",
    brand: null,
    model: null,
    modelCode: null,
    speeds: null,
    confidence: "high",
    evidence: "test",
    ...partial,
  };
}

describe("normalization", () => {
  it("strips accents, case and punctuation", () => {
    expect(normalizeTokens("  Dérailleur — XG-1270! ")).toEqual(["derailleur", "xg", "1270"]);
    expect(compactForm("CS-XG 1270")).toBe("csxg1270");
  });
});

describe("matchIdentification", () => {
  it("matches exactly on brand, model and range", () => {
    const result = matchIdentification(
      identification({ brand: "SRAM", model: "Force XG-1270 10-30", speeds: 12 }),
      [force1030, force1036, rival1030],
    );
    expect(result.status).toBe("match");
    expect(result.candidates[0]?.component.id).toBe("sram-force-xg-1270-10-30");
    expect(result.candidates[0]?.score).toBeGreaterThanOrEqual(0.8);
  });

  it("ignores case and punctuation", () => {
    const result = matchIdentification(
      identification({ brand: "sram", model: "force xg 1270 (10–30t)" }),
      [force1030, force1036],
    );
    expect(result.candidates[0]?.component.id).toBe("sram-force-xg-1270-10-30");
  });

  it("matches on model code alone", () => {
    const result = matchIdentification(
      identification({ slot: "wheelset", modelCode: "WH-303-STLD-A1" }),
      [wheelset],
    );
    expect(result.status).toBe("match");
    expect(result.candidates[0]?.score).toBeGreaterThanOrEqual(0.92);
    expect(result.candidates[0]?.reasons.join(" ")).toContain("model code");
  });

  it("is ambiguous when the range is unreadable (10-30 vs 10-36)", () => {
    const result = matchIdentification(
      identification({ brand: "SRAM", model: "Force XG-1270", confidence: "low" }),
      [force1030, force1036, rival1030],
    );
    expect(result.status).toBe("ambiguous");
    expect(result.candidates.map((c) => c.component.id)).toEqual([
      "sram-force-xg-1270-10-30",
      "sram-force-xg-1270-10-36",
    ]);
  });

  it("returns none when nothing resembles the reading", () => {
    const result = matchIdentification(
      identification({ brand: "Campagnolo", model: "Super Record 11-29" }),
      [force1030, force1036],
    );
    expect(result.status).toBe("none");
    expect(result.candidates).toEqual([]);
  });

  it("excludes other slots", () => {
    const result = matchIdentification(
      identification({ slot: "cassette", brand: "Zipp", model: "303 S" }),
      [wheelset, force1030],
    );
    expect(result.candidates.every((c) => c.component.slot === "cassette")).toBe(true);
    expect(result.status).toBe("none");
  });

  it("brand alone is never enough", () => {
    const result = matchIdentification(identification({ brand: "SRAM" }), [force1030, rival1030]);
    expect(result.status).toBe("none");
    expect(result.candidates).toEqual([]);
  });

  it("excludes speeds mismatches", () => {
    const result = matchIdentification(
      identification({ brand: "SRAM", model: "Force XG-1270 10-30", speeds: 11 }),
      [force1030],
    );
    expect(result.status).toBe("none");
  });

  it("resolves the GP5000 alias", () => {
    const tire: Component = {
      id: "continental-gp5000-s-tr-28",
      slot: "tires",
      brand: "Continental",
      model: "Grand Prix 5000 S TR 700x28C",
      weightGrams: 280,
      specs: { widthMm: 28, tubelessReady: true },
      sources: source,
    };
    const result = matchIdentification(
      identification({ slot: "tires", brand: "Continental", model: "GP5000 S TR 28" }),
      [tire],
    );
    expect(result.candidates[0]?.component.id).toBe("continental-gp5000-s-tr-28");
    expect(result.candidates[0]?.score).toBeGreaterThanOrEqual(0.45);
  });
});
