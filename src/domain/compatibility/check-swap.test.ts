import { describe, expect, it } from "vitest";
import {
  fakeBike,
  fakeBikeWithSystem,
  fakeBrakesDisc6Bolt,
  fakeCassette11,
  fakeCassette12,
  fakeCassette12Big,
  fakeCassette12Xdr,
  fakeCatalog,
  fakeRearDerailleur12Axs,
  fakeSaddleLight,
  fakeShiftBrakeSystem,
  fakeShiftBrakeSystemRim,
  fakeShifters12,
  fakeTires25Tube,
  fakeTires28,
  fakeTires35,
  fakeWheelsetDisc,
  fakeWheelsetHookless,
  fakeWheelsetRim,
} from "@/domain/__fixtures__/catalog";
import type { Bike } from "@/domain/schemas";
import { checkSwap } from "./check-swap";
import type { SwapCheck } from "./types";

function codes(check: SwapCheck): string[] {
  return check.results.map((result) => result.code);
}

describe("checkSwap", () => {
  it("is ok for an identical, fully known swap and runs every rule touching the slot", () => {
    const check = checkSwap(fakeBike, fakeCatalog, "cassette", fakeCassette12);
    expect(check.status).toBe("ok");
    expect(check.extraParts).toEqual([]);
    expect(check.results.map((result) => result.rule).sort()).toEqual([
      "cassette-capacity",
      "drivetrain-speeds",
      "drivetrain-speeds",
      "drivetrain-speeds",
      "drivetrain-speeds",
      "freehub-body",
    ]);
    expect(check.results.find((result) => result.rule === "freehub-body")?.slots).toEqual([
      "cassette",
      "wheelset",
    ]);
  });

  it("warns and lists extra parts when the freehub body must change", () => {
    const check = checkSwap(fakeBike, fakeCatalog, "cassette", fakeCassette12Xdr);
    expect(check.status).toBe("warning");
    expect(check.extraParts).toEqual(["freehub-body:sram-xdr"]);
  });

  it("is incompatible for a speed mismatch and lists every mismatch", () => {
    const check = checkSwap(fakeBike, fakeCatalog, "cassette", fakeCassette11);
    expect(check.status).toBe("incompatible");
    expect(codes(check).filter((code) => code === "speeds-mismatch")).toHaveLength(4);
  });

  it("is incompatible when the cassette exceeds the derailleur capacity", () => {
    const check = checkSwap(fakeBike, fakeCatalog, "cassette", fakeCassette12Big);
    expect(check.status).toBe("incompatible");
    expect(codes(check)).toContain("cassette-exceeds-derailleur-capacity");
  });

  it("checks the shifting system against the shifters", () => {
    const check = checkSwap(fakeBike, fakeCatalog, "rearDerailleur", fakeRearDerailleur12Axs);
    expect(check.status).toBe("incompatible");
    expect(codes(check)).toContain("shifting-mismatch");
    expect(codes(check)).toContain("cassette-capacity-ok");
  });

  it("checks a wheelset against the frame, brakes, cassette and tires", () => {
    const check = checkSwap(fakeBike, fakeCatalog, "wheelset", fakeWheelsetRim);
    expect(check.status).toBe("incompatible");
    const brake = check.results.filter((result) => result.rule === "brake-type");
    expect(brake.map((result) => result.slots[1]).sort()).toEqual(["brakes", "frame"]);
    expect(brake.every((result) => result.status === "incompatible")).toBe(true);
    expect(codes(check)).toEqual(
      expect.arrayContaining([
        "front-axle-mismatch",
        "rear-axle-mismatch",
        "rotor-mount-not-applicable",
        "freehub-unsupported",
      ]),
    );
  });

  it("accepts a compatible hookless wheelset with tubeless tires", () => {
    expect(checkSwap(fakeBike, fakeCatalog, "wheelset", fakeWheelsetHookless).status).toBe("ok");
  });

  it("rejects non-tubeless tires on a hookless wheelset", () => {
    const bike: Bike = {
      ...fakeBike,
      parts: { ...fakeBike.parts, wheelset: { componentId: fakeWheelsetHookless.id } },
    };
    const check = checkSwap(bike, fakeCatalog, "tires", fakeTires25Tube);
    expect(check.status).toBe("incompatible");
    expect(codes(check)).toContain("hookless-needs-tubeless-tire");
  });

  it("lists both the frame clearance and the rim range for a too-wide tire", () => {
    const check = checkSwap(fakeBike, fakeCatalog, "tires", fakeTires35);
    expect(check.status).toBe("incompatible");
    expect(codes(check).sort()).toEqual(["tire-too-wide-for-frame", "tire-wider-than-recommended"]);
  });

  it("warns about a rotor adapter for 6-bolt brakes on a centerlock wheelset", () => {
    const check = checkSwap(fakeBike, fakeCatalog, "brakes", fakeBrakesDisc6Bolt);
    expect(check.status).toBe("warning");
    expect(check.extraParts).toEqual(["rotor-adapter:centerlock-to-6-bolt"]);
  });

  it("is ok with no rules for slots without compatibility rules", () => {
    expect(checkSwap(fakeBike, fakeCatalog, "saddle", fakeSaddleLight)).toEqual({
      status: "ok",
      results: [],
      extraParts: [],
    });
  });

  it("is unknown when a counterpart is unidentified or not in the catalog", () => {
    const bike: Bike = {
      ...fakeBike,
      parts: {
        ...fakeBike.parts,
        chain: { unknown: true },
        crankset: { componentId: "not-in-catalog" },
      },
    };
    const check = checkSwap(bike, fakeCatalog, "cassette", fakeCassette12);
    expect(check.status).toBe("unknown");
    expect(codes(check).filter((code) => code === "speeds-unknown")).toHaveLength(2);
  });

  it("is unknown when a frame constraint is missing", () => {
    const bike: Bike = { ...fakeBike, constraints: {} };
    const check = checkSwap(bike, fakeCatalog, "tires", fakeTires28);
    expect(check.status).toBe("unknown");
    expect(codes(check)).toContain("tire-clearance-unknown");
  });

  it("skips rules whose counterpart is absent from the bike (e.g. 1x, no front derailleur)", () => {
    const parts = { ...fakeBike.parts };
    delete parts.frontDerailleur;
    const bike: Bike = { ...fakeBike, parts };
    const check = checkSwap(bike, fakeCatalog, "shifters", fakeShifters12);
    expect(check.results.some((result) => result.slots.includes("frontDerailleur"))).toBe(false);
    expect(check.status).toBe("ok");
  });

  it("ranks warning above unknown", () => {
    const bike: Bike = { ...fakeBike, parts: { ...fakeBike.parts, chain: { unknown: true } } };
    expect(checkSwap(bike, fakeCatalog, "cassette", fakeCassette12Xdr).status).toBe("warning");
  });

  describe("rotors recorded on the bike", () => {
    it("compares a new wheel's hub with the bike's own rotors, not the brakes' specified rotors", () => {
      // fakeBike's brakes are specified with Center Lock rotors; the rider actually runs 6-bolt.
      const bike = { ...fakeBike, rotorMount: "6-bolt" as const };
      const rotor = checkSwap(bike, fakeCatalog, "wheelset", fakeWheelsetDisc).results.find(
        (r) => r.rule === "rotor-mount",
      );
      expect(rotor).toMatchObject({ status: "warning", code: "rotor-mount-adapter-needed" });
    });

    it("knows the rotors of a shift-brake system bike when the rider recorded them", () => {
      const bike = { ...fakeBikeWithSystem, rotorMount: "centerlock" as const };
      const system = {
        ...fakeShiftBrakeSystem,
        specs: { ...fakeShiftBrakeSystem.specs, integratedBrakes: { brakeType: "disc" as const } },
      };
      const catalog = fakeCatalog.map((c) => (c.id === system.id ? system : c));
      const rotor = checkSwap(bike, catalog, "wheelset", fakeWheelsetDisc).results.find(
        (r) => r.rule === "rotor-mount",
      );
      expect(rotor?.status).toBe("ok");
    });

    it("keeps the bike's rotors when only the calipers change", () => {
      const bike = { ...fakeBike, rotorMount: "centerlock" as const };
      const rotor = checkSwap(bike, fakeCatalog, "brakes", fakeBrakesDisc6Bolt).results.find(
        (r) => r.rule === "rotor-mount",
      );
      expect(rotor?.status).toBe("ok");
    });
  });

  describe("integrated shift-brake systems", () => {
    it("checks a wheelset against the brakes of the system", () => {
      const check = checkSwap(fakeBikeWithSystem, fakeCatalog, "wheelset", fakeWheelsetDisc);
      const brakeRules = check.results.filter((r) => r.slots.includes("brakes"));
      expect(brakeRules.map((r) => r.rule).sort()).toEqual(["brake-type", "rotor-mount"]);
      expect(brakeRules.every((r) => r.status === "ok")).toBe(true);
    });

    it("rejects a rim-brake system on a disc frame", () => {
      const check = checkSwap(fakeBikeWithSystem, fakeCatalog, "shifters", fakeShiftBrakeSystemRim);
      expect(check.status).toBe("incompatible");
      expect(check.results).toContainEqual(
        expect.objectContaining({ rule: "brake-type", slots: ["brakes", "frame"] }),
      );
    });

    it("uses the system's brakes when it replaces separate levers and calipers", () => {
      const check = checkSwap(fakeBike, fakeCatalog, "shifters", fakeShiftBrakeSystemRim);
      expect(check.results).toContainEqual(
        expect.objectContaining({
          rule: "brake-type",
          slots: ["brakes", "frame"],
          status: "incompatible",
        }),
      );
    });

    it("makes brake rules unknown when a system is replaced by levers only", () => {
      const check = checkSwap(fakeBikeWithSystem, fakeCatalog, "shifters", fakeShifters12);
      const brake = check.results.filter((r) => r.slots.includes("brakes"));
      expect(brake.length).toBeGreaterThan(0);
      expect(brake.every((r) => r.status === "unknown")).toBe(true);
    });
  });

  it("is incompatible when the candidate belongs to another slot, without throwing", () => {
    expect(checkSwap(fakeBike, fakeCatalog, "chain", fakeCassette12)).toEqual({
      status: "incompatible",
      results: [],
      extraParts: [],
      code: "candidate-slot-mismatch",
    });
  });
});
