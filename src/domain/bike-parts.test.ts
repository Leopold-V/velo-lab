import { describe, expect, it } from "vitest";
import {
  fakeBike,
  fakeCassette12,
  fakeCassette11,
  fakeCatalog,
} from "@/domain/__fixtures__/catalog";
import { resolvePart, swapPart } from "./bike-parts";

describe("resolvePart", () => {
  it("resolves a matched component", () => {
    expect(resolvePart(fakeBike, fakeCatalog, "cassette")).toEqual({
      kind: "component",
      component: fakeCassette12,
    });
  });

  it("is absent when the slot is not on the bike", () => {
    expect(resolvePart(fakeBike, fakeCatalog, "pedals")).toEqual({ kind: "absent" });
  });

  it("is unknown for an unidentified part, a missing id or a wrong-slot id", () => {
    const bike = {
      ...fakeBike,
      parts: {
        cassette: { unknown: true as const },
        chain: { componentId: "does-not-exist" },
        crankset: { componentId: fakeCassette12.id },
      },
    };
    expect(resolvePart(bike, fakeCatalog, "cassette")).toEqual({ kind: "unknown" });
    expect(resolvePart(bike, fakeCatalog, "chain")).toEqual({ kind: "unknown" });
    expect(resolvePart(bike, fakeCatalog, "crankset")).toEqual({ kind: "unknown" });
  });
});

describe("swapPart", () => {
  it("returns a new bike with the slot replaced and leaves the original untouched", () => {
    const swapped = swapPart(fakeBike, "cassette", fakeCassette11.id);
    expect(swapped.parts.cassette).toEqual({ componentId: fakeCassette11.id });
    expect(fakeBike.parts.cassette).toEqual({ componentId: fakeCassette12.id });
    expect(swapped.parts.chain).toEqual(fakeBike.parts.chain);
  });
});
