import { describe, expect, it } from "vitest";

import { identificationSchema } from "./identification";
import {
  clampMarkerPosition,
  FALLBACK_MARKER_POSITIONS,
  resolveMarkerPosition,
} from "./marker-positions";
import { SLOTS } from "./schemas/slot";

describe("part position schema", () => {
  const base = {
    slot: "cassette",
    brand: "SRAM",
    model: "Force XG-1270",
    modelCode: null,
    speeds: 12,
    confidence: "high",
    evidence: "cogs visible",
  };

  it("accepts a fractional position, null, and absence", () => {
    expect(
      identificationSchema.parse({ ...base, position: { x: 0.25, y: 0.66 } }).position,
    ).toEqual({ x: 0.25, y: 0.66 });
    expect(identificationSchema.parse({ ...base, position: null }).position).toBeNull();
    expect(identificationSchema.parse(base).position).toBeUndefined();
  });

  it("rejects percentages and out-of-frame positions", () => {
    expect(identificationSchema.safeParse({ ...base, position: { x: 25, y: 66 } }).success).toBe(
      false,
    );
    expect(identificationSchema.safeParse({ ...base, position: { x: -0.1, y: 0.5 } }).success).toBe(
      false,
    );
    expect(identificationSchema.safeParse({ ...base, position: { x: 0.5 } }).success).toBe(false);
  });
});

describe("marker position resolution", () => {
  it("prefers the rider correction, then the model position, then the mockup fallback", () => {
    const identified = { x: 0.3, y: 0.7 };
    const corrected = { x: 0.32, y: 0.72 };
    expect(resolveMarkerPosition("cassette", identified, corrected)).toEqual(corrected);
    expect(resolveMarkerPosition("cassette", identified, undefined)).toEqual(identified);
    expect(resolveMarkerPosition("cassette", null, undefined)).toEqual(
      FALLBACK_MARKER_POSITIONS.cassette,
    );
    expect(resolveMarkerPosition("cassette", undefined, undefined)).toEqual(
      FALLBACK_MARKER_POSITIONS.cassette,
    );
  });

  it("has an in-frame fallback for every slot", () => {
    for (const slot of SLOTS) {
      const position = FALLBACK_MARKER_POSITIONS[slot];
      expect(position.x).toBeGreaterThan(0);
      expect(position.x).toBeLessThan(1);
      expect(position.y).toBeGreaterThan(0);
      expect(position.y).toBeLessThan(1);
    }
  });

  it("clamps dragged positions inside the photo", () => {
    expect(clampMarkerPosition({ x: -0.5, y: 1.4 })).toEqual({ x: 0.02, y: 0.98 });
    expect(clampMarkerPosition({ x: 0.5, y: 0.5 })).toEqual({ x: 0.5, y: 0.5 });
  });
});
