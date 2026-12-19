import { describe, expect, it } from "vitest";

import type { Identification } from "./identification";
import {
  closeUpRequests,
  mergeCloseUpRound,
  mergeIdentifications,
  mergeRotorObservations,
} from "./merge-identifications";

function item(partial: Partial<Identification> & Pick<Identification, "slot">): Identification {
  return {
    brand: null,
    model: null,
    modelCode: null,
    speeds: null,
    confidence: "medium",
    position: null,
    evidence: "seen",
    ...partial,
  };
}

describe("mergeIdentifications", () => {
  it("keeps the most confident reading per slot, with provenance", () => {
    const merged = mergeIdentifications([
      {
        kind: "whole",
        photoIndex: 0,
        identifications: [
          item({ slot: "cassette", brand: "SRAM", model: "Force XG-1270", confidence: "low" }),
        ],
      },
      {
        kind: "drivetrain",
        photoIndex: 1,
        identifications: [
          item({
            slot: "cassette",
            brand: "SRAM",
            model: "Force XG-1270 10-30",
            confidence: "high",
          }),
        ],
      },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.model).toBe("Force XG-1270 10-30");
    expect(merged[0]?.sourceKind).toBe("drivetrain");
    expect(merged[0]?.sourcePhotoIndex).toBe(1);
  });

  it("positions only come from the whole-bike photo", () => {
    const merged = mergeIdentifications([
      {
        kind: "whole",
        photoIndex: 0,
        identifications: [
          item({ slot: "wheelset", confidence: "medium", position: { x: 0.26, y: 0.66 } }),
        ],
      },
      {
        kind: "wheels",
        photoIndex: 1,
        identifications: [
          item({ slot: "wheelset", confidence: "high", position: { x: 0.5, y: 0.5 } }),
          item({ slot: "tires", confidence: "high", position: { x: 0.4, y: 0.4 } }),
        ],
      },
    ]);
    const wheelset = merged.find((entry) => entry.slot === "wheelset");
    const tires = merged.find((entry) => entry.slot === "tires");
    expect(wheelset?.position).toEqual({ x: 0.26, y: 0.66 });
    expect(tires?.position).toBeNull();
  });

  it("breaks confidence ties by model code, then close-up over whole", () => {
    const merged = mergeIdentifications([
      {
        kind: "whole",
        photoIndex: 0,
        identifications: [item({ slot: "pedals", brand: "Shimano", model: "105" })],
      },
      {
        kind: "other",
        photoIndex: 1,
        identifications: [
          item({ slot: "pedals", brand: "Shimano", model: "105", modelCode: "PD-R7000" }),
        ],
      },
    ]);
    expect(merged[0]?.modelCode).toBe("PD-R7000");
  });

  it("does not let a weaker close-up downgrade a sure reading", () => {
    const existing = mergeIdentifications([
      {
        kind: "whole",
        photoIndex: 0,
        identifications: [
          item({
            slot: "crankset",
            brand: "SRAM",
            model: "Force 48/35",
            confidence: "high",
            position: { x: 0.46, y: 0.66 },
          }),
        ],
      },
    ]);
    const merged = mergeCloseUpRound(existing, {
      kind: "drivetrain",
      photoIndex: 3,
      identifications: [item({ slot: "crankset", confidence: "low" })],
    });
    expect(merged[0]?.model).toBe("Force 48/35");
    expect(merged[0]?.position).toEqual({ x: 0.46, y: 0.66 });
    expect(merged[0]?.sourceKind).toBe("whole");
  });

  it("adds slots only seen in a close-up", () => {
    const merged = mergeCloseUpRound([], {
      kind: "drivetrain",
      photoIndex: 2,
      identifications: [item({ slot: "rearDerailleur", confidence: "high" })],
    });
    expect(merged.map((entry) => entry.slot)).toEqual(["rearDerailleur"]);
  });
});

describe("closeUpRequests", () => {
  it("asks for low-confidence, ambiguous, unmatched and missing key parts", () => {
    const requests = closeUpRequests([
      { slot: "wheelset", confidence: "high", matchStatus: "match" },
      { slot: "cassette", confidence: "low", matchStatus: "ambiguous" },
      { slot: "tires", confidence: "medium", matchStatus: "none" },
    ]);
    expect(requests).toEqual([
      { slot: "cassette", reason: "ambiguous", kind: "drivetrain" },
      { slot: "tires", reason: "no-match", kind: "wheels" },
      { slot: "rearDerailleur", reason: "missing", kind: "drivetrain" },
      { slot: "crankset", reason: "missing", kind: "drivetrain" },
    ]);
  });

  it("asks nothing when everything key is sure", () => {
    const requests = closeUpRequests([
      { slot: "wheelset", confidence: "high", matchStatus: "match" },
      { slot: "rearDerailleur", confidence: "high", matchStatus: "match" },
      { slot: "cassette", confidence: "medium", matchStatus: "match" },
      { slot: "crankset", confidence: "high", matchStatus: "match" },
    ]);
    expect(requests).toEqual([]);
  });
});

describe("mergeRotorObservations", () => {
  it("keeps the most confident known mount", () => {
    expect(
      mergeRotorObservations([
        { mount: null, confidence: "low", evidence: "hubs hidden" },
        { mount: "centerlock", confidence: "medium", evidence: "lockring, photo 1" },
        { mount: "centerlock", confidence: "high", evidence: "splined lockring, close-up" },
      ]),
    ).toEqual({ mount: "centerlock", confidence: "high", evidence: "splined lockring, close-up" });
  });

  it("returns undefined when nothing was observed", () => {
    expect(mergeRotorObservations([])).toBeUndefined();
    expect(mergeRotorObservations([undefined])).toBeUndefined();
  });

  it("does not pick a side when equally confident photos disagree", () => {
    expect(
      mergeRotorObservations([
        { mount: "centerlock", confidence: "medium", evidence: "a" },
        { mount: "6-bolt", confidence: "medium", evidence: "b" },
      ]),
    ).toEqual({ mount: null, confidence: "low", evidence: "Photos disagree on the rotor mount." });
  });
});
