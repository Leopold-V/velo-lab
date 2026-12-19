import { describe, expect, it } from "vitest";
import {
  fakeBike,
  fakeBikeWithSystem,
  fakeBrakesDisc,
  fakeCassette11,
  fakeCassette12,
  fakeCatalog,
  fakeShiftBrakeSystem,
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

describe("resolvePart with an integrated shift-brake system", () => {
  it("resolves unidentified brakes as included in the system", () => {
    const resolved = resolvePart(fakeBikeWithSystem, fakeCatalog, "brakes");
    expect(resolved.kind).toBe("included");
    expect(resolved.kind === "included" && resolved.by.id).toBe(fakeShiftBrakeSystem.id);
  });

  it("also treats brakes missing from the bike as included", () => {
    const bike = {
      ...fakeBikeWithSystem,
      parts: { ...fakeBikeWithSystem.parts, brakes: undefined },
    };
    expect(resolvePart(bike, fakeCatalog, "brakes").kind).toBe("included");
  });

  it("is included even if calipers were also identified (the system replaces them)", () => {
    const bike = {
      ...fakeBikeWithSystem,
      parts: { ...fakeBikeWithSystem.parts, brakes: { componentId: fakeBrakesDisc.id } },
    };
    expect(resolvePart(bike, fakeCatalog, "brakes").kind).toBe("included");
  });

  it("stays unknown with ordinary shifters", () => {
    const bike = { ...fakeBike, parts: { ...fakeBike.parts, brakes: { unknown: true as const } } };
    expect(resolvePart(bike, fakeCatalog, "brakes").kind).toBe("unknown");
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
