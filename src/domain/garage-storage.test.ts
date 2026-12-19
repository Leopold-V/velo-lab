import { describe, expect, it } from "vitest";

import { DEMO_BIKE } from "./demo-bike";
import {
  parsePendingIdentification,
  parseSavedGarage,
  serializePendingIdentification,
  serializeSavedGarage,
} from "./garage-storage";
import { decodeJpegDataUrl, identifyResponseSchema } from "./identify-api";

const TINY_JPEG = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64")}`;

describe("saved garage storage", () => {
  it("round-trips a bike with photo", () => {
    const raw = serializeSavedGarage({
      version: 1,
      bike: DEMO_BIKE,
      photoDataUrl: TINY_JPEG,
      savedAt: "2026-12-19T17:00:00.000Z",
    });
    const parsed = parseSavedGarage(raw);
    expect(parsed?.bike.id).toBe(DEMO_BIKE.id);
    expect(parsed?.photoDataUrl).toBe(TINY_JPEG);
  });

  it("rejects corrupt, wrong-version and non-JPEG payloads as absent", () => {
    expect(parseSavedGarage(null)).toBeNull();
    expect(parseSavedGarage("not json")).toBeNull();
    expect(parseSavedGarage(JSON.stringify({ version: 2 }))).toBeNull();
    expect(
      parseSavedGarage(
        JSON.stringify({
          version: 1,
          bike: DEMO_BIKE,
          photoDataUrl: "data:image/png;base64,AAAA",
          savedAt: "2026-12-19T17:00:00.000Z",
        }),
      ),
    ).toBeNull();
  });
});

describe("pending identification storage", () => {
  it("round-trips demo flag and identifications", () => {
    const raw = serializePendingIdentification({
      version: 1,
      demo: true,
      identifications: [
        {
          slot: "cassette",
          brand: "SRAM",
          model: "Force XG-1270",
          modelCode: null,
          speeds: 12,
          confidence: "low",
          evidence: "range not readable",
        },
      ],
    });
    const parsed = parsePendingIdentification(raw);
    expect(parsed?.demo).toBe(true);
    expect(parsed?.identifications[0]?.slot).toBe("cassette");
  });
});

describe("identify API contract", () => {
  it("decodes a JPEG data URL and rejects mislabelled payloads", () => {
    expect(decodeJpegDataUrl(TINY_JPEG)?.[0]).toBe(0xff);
    expect(decodeJpegDataUrl("data:image/jpeg;base64,AAAA")).toBeNull();
    expect(decodeJpegDataUrl("data:image/png;base64,AAAA")).toBeNull();
  });

  it("validates the demo response shape", () => {
    const parsed = identifyResponseSchema.parse({ demo: true, identifications: [] });
    expect(parsed.demo).toBe(true);
    expect(() => identifyResponseSchema.parse({ identifications: [] })).toThrow();
  });
});
