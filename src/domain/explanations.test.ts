import { describe, expect, it } from "vitest";
import {
  fakeBike,
  fakeBrakesDisc6Bolt,
  fakeBrakesRim,
  fakeCassette11,
  fakeCassette12,
  fakeCassette12Big,
  fakeCassette12Xdr,
  fakeCatalog,
  fakeRearDerailleur12Axs,
  fakeSaddleLight,
  fakeTires25Tube,
  fakeTires28,
  fakeTires35,
  fakeWheelsetDisc,
  fakeWheelsetHookless,
  fakeWheelsetRim,
} from "@/domain/__fixtures__/catalog";
import {
  AXLE_STANDARD_CODES,
  BRAKE_TYPE_CODES,
  CASSETTE_CAPACITY_CODES,
  COMPATIBILITY_CODES,
  DRIVETRAIN_SPEEDS_CODES,
  EXTRA_PART_IDS,
  FREEHUB_BODY_CODES,
  ROTOR_MOUNT_CODES,
  SHIFTING_SYSTEM_CODES,
  TIRE_CLEARANCE_CODES,
  TIRE_RIM_CODES,
  checkSwap,
  type RuleId,
  type SwapCheck,
} from "@/domain/compatibility";
import type { Bike, Component, Slot } from "@/domain/schemas";
import {
  CODE_EXPLANATIONS,
  EXPLANATION_KEYS,
  EXTRA_PART_KEYS,
  explainSwap,
  rankedReasonCodes,
  type SwapExplanation,
} from "./explanations";

function explain(bike: Bike, slot: Slot, candidate: Component): SwapExplanation {
  const check = checkSwap(bike, fakeCatalog, slot, candidate);
  return explainSwap({ bike, catalog: fakeCatalog, slot, candidate, check });
}

function keys(explanation: SwapExplanation): string[] {
  return explanation.items.map((item) => item.key);
}

const TONE_RANK = { incompatible: 0, warning: 1, unknown: 2, ok: 3 } as const;

/** Which rule (and which slot pair, swapped slot first) produces each family of codes. */
const RULE_CODES: [RuleId, readonly string[], Slot, Slot | "frame"][] = [
  ["drivetrain-speeds", DRIVETRAIN_SPEEDS_CODES, "cassette", "chain"],
  ["freehub-body", FREEHUB_BODY_CODES, "cassette", "wheelset"],
  ["shifting-system", SHIFTING_SYSTEM_CODES, "shifters", "rearDerailleur"],
  ["brake-type", BRAKE_TYPE_CODES, "wheelset", "frame"],
  ["rotor-mount", ROTOR_MOUNT_CODES, "wheelset", "brakes"],
  ["axle-standard", AXLE_STANDARD_CODES, "wheelset", "frame"],
  ["tire-clearance", TIRE_CLEARANCE_CODES, "tires", "frame"],
  ["tire-rim", TIRE_RIM_CODES, "tires", "wheelset"],
  ["cassette-capacity", CASSETTE_CAPACITY_CODES, "cassette", "rearDerailleur"],
];

const CANDIDATE_FOR: Partial<Record<Slot, Component>> = {
  cassette: fakeCassette12,
  wheelset: fakeWheelsetDisc,
  tires: fakeTires28,
  shifters: fakeCatalog.find((c) => c.slot === "shifters"),
};

describe("explanation coverage", () => {
  it("has an explanation entry for every compatibility code", () => {
    for (const code of COMPATIBILITY_CODES) {
      expect(CODE_EXPLANATIONS[code], code).toBeDefined();
    }
    expect(Object.keys(CODE_EXPLANATIONS).sort()).toEqual([...COMPATIBILITY_CODES].sort());
  });

  it("turns every rule code into a sentence of the code's own tone (or stays silent on purpose)", () => {
    const covered = new Set<string>();
    for (const [rule, codes, slot, other] of RULE_CODES) {
      for (const code of codes) {
        covered.add(code);
        const info = CODE_EXPLANATIONS[code as keyof typeof CODE_EXPLANATIONS];
        const candidate = CANDIDATE_FOR[slot];
        if (candidate === undefined) throw new Error(`no candidate for ${slot}`);
        const check: SwapCheck = {
          status: info.tone,
          results: [{ rule, slots: [slot, other], status: info.tone, code }],
          extraParts: [],
        };
        const explanation = explainSwap({
          bike: fakeBike,
          catalog: fakeCatalog,
          slot,
          candidate,
          check,
        });
        if (info.silent) {
          expect(explanation.items, code).toEqual([]);
        } else {
          expect(explanation.items.length, code).toBeGreaterThan(0);
          expect(explanation.items[0]?.tone, code).toBe(info.tone);
          expect(explanation.items[0]?.codes, code).toContain(code);
        }
      }
    }
    // Every code except checkSwap's own "candidate-slot-mismatch" comes from a rule above.
    expect([...COMPATIBILITY_CODES].filter((code) => !covered.has(code))).toEqual([
      "candidate-slot-mismatch",
    ]);
  });

  it("has a label for every extra part id", () => {
    for (const id of EXTRA_PART_IDS) {
      const check: SwapCheck = { status: "warning", results: [], extraParts: [id] };
      const explanation = explainSwap({
        bike: fakeBike,
        catalog: fakeCatalog,
        slot: "cassette",
        candidate: fakeCassette12,
        check,
      });
      expect(explanation.extraParts.map((part) => part.id)).toEqual([id]);
      expect(EXTRA_PART_KEYS).toContain(explanation.extraParts[0]?.key);
    }
  });

  it("only produces keys from the exported key list", () => {
    const swaps: [Slot, Component][] = [
      ["wheelset", fakeWheelsetRim],
      ["wheelset", fakeWheelsetHookless],
      ["cassette", fakeCassette11],
      ["cassette", fakeCassette12Big],
      ["tires", fakeTires35],
      ["brakes", fakeBrakesDisc6Bolt],
    ];
    for (const [slot, candidate] of swaps) {
      for (const item of explain(fakeBike, slot, candidate).items) {
        expect(EXPLANATION_KEYS).toContain(item.key);
      }
    }
  });
});

describe("explainSwap", () => {
  it("blames missing catalog data, not the brakes, when the bike's own rotors are known", () => {
    const specsWithoutRotors = { ...fakeWheelsetDisc.specs, rotorMount: undefined };
    const wheel = {
      ...fakeWheelsetDisc,
      id: "testbrand-wheel-no-rotor-data",
      specs: specsWithoutRotors,
    };
    const bike = {
      ...fakeBike,
      rotorMount: "centerlock" as const,
      parts: { ...fakeBike.parts, brakes: { unknown: true as const } },
    };
    const catalog = [...fakeCatalog, wheel];
    const check = checkSwap(bike, catalog, "wheelset", wheel);
    const keys = explainSwap({
      bike,
      catalog,
      slot: "wheelset",
      candidate: wheel,
      check,
    }).items.map((item) => item.key);
    expect(keys).not.toContain("explain.unknown.unidentified");
    expect(keys).toContain("explain.unknown.data");
  });

  it("explains a clean wheel swap like a mechanic: what carries over, in one sentence", () => {
    const explanation = explain(fakeBike, "wheelset", fakeWheelsetDisc);
    expect(explanation.status).toBe("ok");
    expect(explanation.items[0]).toEqual({
      tone: "ok",
      key: "explain.carryOver.wheelsRotors",
      params: {
        rear: { type: "axle", value: "thru-12x142" },
        mount: { type: "mount", value: "shimano-hg-l2-12" },
      },
      codes: ["front-axle-match", "rear-axle-match", "freehub-supported", "rotor-mount-match"],
    });
    expect(keys(explanation)).toEqual([
      "explain.carryOver.wheelsRotors",
      "explain.brakeType.match",
      "explain.tireRim.ok",
    ]);
  });

  it("puts blocking problems first: rim-brake wheels on a disc frame", () => {
    const explanation = explain(fakeBike, "wheelset", fakeWheelsetRim);
    expect(explanation.status).toBe("incompatible");
    const tones = explanation.items.map((item) => item.tone);
    expect(tones).toEqual([...tones].sort((a, b) => TONE_RANK[a] - TONE_RANK[b]));
    expect(explanation.items[0]).toMatchObject({
      tone: "incompatible",
      key: "explain.brakeType.mismatch.wheelsFrame",
      params: {
        brakeType: { type: "brakeType", value: "rim" },
        otherBrakeType: { type: "brakeType", value: "disc" },
      },
    });
    // The wheel ↔ brakes mismatch says the same thing again: dropped.
    expect(keys(explanation)).not.toContain("explain.brakeType.mismatch.wheelsBrakes");
    expect(keys(explanation)).toContain("explain.axle.rear.mismatch");
    expect(
      explanation.items.find((item) => item.key === "explain.axle.rear.mismatch")?.params,
    ).toEqual({
      axle: { type: "axle", value: "qr-130" },
      frameAxle: { type: "axle", value: "thru-12x142" },
    });
  });

  it("lists no extra parts for a swap that cannot work anyway", () => {
    // XDR cassette on disc wheels with an optional XDR body, but a rim-brake frame.
    const bike: Bike = {
      ...fakeBike,
      constraints: { ...fakeBike.constraints, brakeType: "rim" },
      parts: { ...fakeBike.parts, cassette: { componentId: fakeCassette12Xdr.id } },
    };
    const check = checkSwap(bike, fakeCatalog, "wheelset", fakeWheelsetDisc);
    expect(check.status).toBe("incompatible");
    expect(check.extraParts).toEqual(["freehub-body:sram-xdr"]);
    const explanation = explainSwap({
      bike,
      catalog: fakeCatalog,
      slot: "wheelset",
      candidate: fakeWheelsetDisc,
      check,
    });
    expect(explanation.extraParts).toEqual([]);
  });

  it("ranks badge reasons like the sentences: brake type before freehub", () => {
    const check = checkSwap(fakeBike, fakeCatalog, "wheelset", fakeWheelsetRim);
    expect(rankedReasonCodes(check)[0]).toBe("brake-type-mismatch");
    expect(rankedReasonCodes(check)).not.toContain("brake-type-match");
  });

  it("does not say the brake type is unchecked when the frame already settles it", () => {
    const bike: Bike = {
      ...fakeBike,
      parts: { ...fakeBike.parts, brakes: { unknown: true, label: "Some calipers" } },
    };
    const check = checkSwap(bike, fakeCatalog, "wheelset", fakeWheelsetDisc);
    expect(check.results.map((r) => r.code)).toContain("brake-type-unknown");
    expect(rankedReasonCodes(check)).toEqual(["rotor-mount-unknown"]);
    const explanation = explainSwap({
      bike,
      catalog: fakeCatalog,
      slot: "wheelset",
      candidate: fakeWheelsetDisc,
      check,
    });
    expect(explanation.items.find((item) => item.tone === "unknown")?.params.checks).toEqual({
      type: "checks",
      value: ["rotor-mount"],
    });
  });

  it("lists the freehub body as an extra part for an XDR cassette", () => {
    const explanation = explain(fakeBike, "cassette", fakeCassette12Xdr);
    expect(explanation.status).toBe("warning");
    expect(explanation.items[0]).toMatchObject({
      tone: "warning",
      key: "explain.freehub.swapNeeded.cassette",
      params: { mount: { type: "mount", value: "sram-xdr" } },
    });
    expect(explanation.extraParts).toEqual([
      {
        id: "freehub-body:sram-xdr",
        key: "explain.extra.freehub",
        params: { mount: { type: "mount", value: "sram-xdr" } },
      },
    ]);
  });

  it("merges the speed checks across the drivetrain into one sentence", () => {
    const ok = explain(fakeBike, "cassette", fakeCassette12);
    expect(keys(ok).filter((key) => key === "explain.speeds.match")).toHaveLength(1);
    expect(ok.items.find((item) => item.key === "explain.speeds.match")?.params).toEqual({
      speeds: { type: "count", value: 12 },
    });

    const bad = explain(fakeBike, "cassette", fakeCassette11);
    expect(bad.items[0]).toEqual({
      tone: "incompatible",
      key: "explain.speeds.mismatch",
      params: { speeds: { type: "count", value: 11 }, otherSpeeds: { type: "count", value: 12 } },
      codes: ["speeds-mismatch"],
    });
    expect(keys(bad).filter((key) => key === "explain.speeds.mismatch")).toHaveLength(1);
  });

  it("explains derailleur capacity with the cog counts from the data", () => {
    const explanation = explain(fakeBike, "cassette", fakeCassette12Big);
    expect(explanation.items[0]).toMatchObject({
      key: "explain.capacity.exceeded",
      params: {
        largestCog: { type: "count", value: 36 },
        maxCog: { type: "count", value: 34 },
      },
    });
  });

  it("explains tire clearance and hookless rules", () => {
    const wide = explain(fakeBike, "tires", fakeTires35);
    expect(wide.items[0]).toMatchObject({
      tone: "incompatible",
      key: "explain.clearance.tooWide",
      params: { width: { type: "mm", value: 35 }, max: { type: "mm", value: 32 } },
    });

    const hooklessBike: Bike = {
      ...fakeBike,
      parts: { ...fakeBike.parts, wheelset: { componentId: fakeWheelsetHookless.id } },
    };
    const tubeTires = explain(hooklessBike, "tires", fakeTires25Tube);
    expect(tubeTires.items[0]?.key).toBe("explain.tireRim.needsTubeless.tires");

    const tubeBike: Bike = {
      ...fakeBike,
      parts: { ...fakeBike.parts, tires: { componentId: fakeTires25Tube.id } },
    };
    expect(explain(tubeBike, "wheelset", fakeWheelsetHookless).items[0]?.key).toBe(
      "explain.tireRim.needsTubeless.wheels",
    );
  });

  it("warns about rotor adapters with the extra part", () => {
    const explanation = explain(fakeBike, "brakes", fakeBrakesDisc6Bolt);
    expect(explanation.items[0]?.key).toBe("explain.rotorMount.adapterNeeded");
    expect(explanation.extraParts.map((part) => part.key)).toEqual(["explain.extra.rotorAdapter"]);
  });

  it("explains rim brakes on a disc frame from the brakes side", () => {
    const explanation = explain(fakeBike, "brakes", fakeBrakesRim);
    expect(keys(explanation)[0]).toBe("explain.brakeType.mismatch.brakesFrame");
    expect(keys(explanation)).not.toContain("explain.brakeType.mismatch.brakesWheels");
  });

  it("says honestly what it cannot check, grouped by what is missing", () => {
    const vagueBike: Bike = {
      ...fakeBike,
      constraints: {},
      parts: { ...fakeBike.parts, brakes: { unknown: true, label: "Some calipers" } },
    };
    const explanation = explain(vagueBike, "wheelset", fakeWheelsetDisc);
    const unknowns = explanation.items.filter((item) => item.tone === "unknown");
    expect(unknowns).toEqual([
      {
        tone: "unknown",
        key: "explain.unknown.frame",
        params: { checks: { type: "checks", value: ["brake-type", "axles"] } },
        codes: ["brake-type-unknown", "front-axle-unknown", "rear-axle-unknown"],
      },
      {
        tone: "unknown",
        key: "explain.unknown.unidentified",
        params: {
          part: { type: "part", value: "brakes" },
          checks: { type: "checks", value: ["brake-type", "rotor-mount"] },
        },
        codes: ["brake-type-unknown", "rotor-mount-unknown"],
      },
    ]);
    // No axle match → no carry-over sentence; the freehub still carries over on its own.
    expect(keys(explanation)).toContain("explain.freehub.supported.wheels");
  });

  it("blames the catalog, not the rider, when an identified part lacks data", () => {
    const noCapacity = { ...fakeRearDerailleur12Axs, specs: { ...fakeRearDerailleur12Axs.specs } };
    delete noCapacity.specs.maxCog;
    const catalog = [...fakeCatalog, { ...noCapacity, id: "testbrand-rd-no-capacity" }];
    const bike: Bike = {
      ...fakeBike,
      parts: { ...fakeBike.parts, rearDerailleur: { componentId: "testbrand-rd-no-capacity" } },
    };
    const check = checkSwap(bike, catalog, "cassette", fakeCassette12);
    const explanation = explainSwap({
      bike,
      catalog,
      slot: "cassette",
      candidate: fakeCassette12,
      check,
    });
    expect(explanation.items.find((item) => item.tone === "unknown")).toMatchObject({
      key: "explain.unknown.data",
      params: { checks: { type: "checks", value: ["cassette-capacity"] } },
    });
  });

  it("says when no rule applies to a part instead of implying it was checked", () => {
    const explanation = explain(fakeBike, "saddle", fakeSaddleLight);
    expect(explanation.items).toEqual([
      { tone: "unknown", key: "explain.noRules", params: {}, codes: [] },
    ]);
  });

  it("explains an invalid swap", () => {
    const explanation = explain(fakeBike, "saddle", fakeCassette12);
    expect(explanation.status).toBe("incompatible");
    expect(keys(explanation)).toEqual(["explain.slotMismatch"]);
  });

  it("never carries a number that is not in the data", () => {
    const explanation = explain(fakeBike, "tires", fakeTires28);
    const numbers = explanation.items.flatMap((item) =>
      Object.values(item.params).flatMap((param) =>
        param.type === "mm" || param.type === "count"
          ? [param.value]
          : param.type === "mmRange"
            ? [param.min, param.max]
            : [],
      ),
    );
    // 28 (tire), 32 (frame clearance), 25–32 (rim range): all from the fixtures.
    expect(new Set(numbers)).toEqual(new Set([28, 32, 25]));
  });
});
