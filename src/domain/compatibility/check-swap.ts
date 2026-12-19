import { resolvePart, shiftBrakeSystemOf } from "@/domain/bike-parts";
import type { Bike, BrakesSpecs, Catalog, Component, ComponentOf, Slot } from "@/domain/schemas";
import { isComponentOf } from "@/domain/schemas";
import { checkAxleStandard } from "./axle-standard";
import { checkBrakeType } from "./brake-type";
import { checkCassetteCapacity } from "./cassette-capacity";
import { checkDrivetrainSpeeds } from "./drivetrain-speeds";
import { checkFreehubBody } from "./freehub-body";
import { checkRotorMount } from "./rotor-mount";
import { checkShiftingSystem } from "./shifting-system";
import { checkTireClearance } from "./tire-clearance";
import { checkTireRim } from "./tire-rim";
import type { CompatibilityResult, RuleId, SwapCheck, SwapRuleResult } from "./types";
import { worstStatus } from "./types";

/** Codes `checkSwap` sets itself when the swap is invalid and no rule ran. */
export const SWAP_CODES = ["candidate-slot-mismatch"] as const;
export type SwapCode = (typeof SWAP_CODES)[number];

/** The component in each slot of the bike after the swap; `undefined` = unknown or absent. */
interface SwapContext {
  part<S extends Slot>(slot: S): ComponentOf<S> | undefined;
  /** Brake specs after the swap: a shift-brake system's own brakes, else the brakes slot's. */
  brakes(): BrakesSpecs | undefined;
  /** The rotors the hubs must fit: the bike's recorded rotors, else the brakes' specified ones. */
  rotors(): Pick<BrakesSpecs, "brakeType" | "rotorMount"> | undefined;
  frame: Bike["constraints"];
}

interface PairCheck {
  rule: RuleId;
  slots: [Slot, Slot | "frame"];
  run(ctx: SwapContext): CompatibilityResult;
}

/** Slots whose parts carry a speed count (SPEC §9 "Drivetrain speeds"). */
const DRIVETRAIN_SLOTS = ["cassette", "chain", "shifters", "rearDerailleur", "crankset"] as const;

function speedsOf(ctx: SwapContext, slot: (typeof DRIVETRAIN_SLOTS)[number]): number | undefined {
  return ctx.part(slot)?.specs.speeds;
}

function drivetrainPairs(): PairCheck[] {
  const pairs: PairCheck[] = [];
  DRIVETRAIN_SLOTS.forEach((a, index) => {
    for (const b of DRIVETRAIN_SLOTS.slice(index + 1)) {
      pairs.push({
        rule: "drivetrain-speeds",
        slots: [a, b],
        run: (ctx) => checkDrivetrainSpeeds(speedsOf(ctx, a), speedsOf(ctx, b)),
      });
    }
  });
  return pairs;
}

/** Every pairwise check on a bike. `checkSwap` runs those touching the changed slot. */
const PAIR_CHECKS: readonly PairCheck[] = [
  ...drivetrainPairs(),
  {
    rule: "freehub-body",
    slots: ["cassette", "wheelset"],
    run: (ctx) => checkFreehubBody(ctx.part("cassette")?.specs, ctx.part("wheelset")?.specs),
  },
  {
    rule: "cassette-capacity",
    slots: ["cassette", "rearDerailleur"],
    run: (ctx) =>
      checkCassetteCapacity(
        ctx.part("cassette")?.specs.largestCog,
        ctx.part("rearDerailleur")?.specs.maxCog,
      ),
  },
  {
    rule: "shifting-system",
    slots: ["shifters", "rearDerailleur"],
    run: (ctx) =>
      checkShiftingSystem(
        ctx.part("shifters")?.specs.shiftingSystem,
        ctx.part("rearDerailleur")?.specs.shiftingSystem,
      ),
  },
  {
    rule: "shifting-system",
    slots: ["shifters", "frontDerailleur"],
    run: (ctx) =>
      checkShiftingSystem(
        ctx.part("shifters")?.specs.shiftingSystem,
        ctx.part("frontDerailleur")?.specs.shiftingSystem,
      ),
  },
  {
    rule: "brake-type",
    slots: ["wheelset", "frame"],
    run: (ctx) => checkBrakeType(ctx.part("wheelset")?.specs.brakeType, ctx.frame.brakeType),
  },
  {
    rule: "brake-type",
    slots: ["brakes", "frame"],
    run: (ctx) => checkBrakeType(ctx.brakes()?.brakeType, ctx.frame.brakeType),
  },
  {
    rule: "brake-type",
    slots: ["wheelset", "brakes"],
    run: (ctx) => checkBrakeType(ctx.part("wheelset")?.specs.brakeType, ctx.brakes()?.brakeType),
  },
  {
    rule: "rotor-mount",
    slots: ["wheelset", "brakes"],
    run: (ctx) => checkRotorMount(ctx.part("wheelset")?.specs, ctx.rotors()),
  },
  {
    rule: "axle-standard",
    slots: ["wheelset", "frame"],
    run: (ctx) =>
      checkAxleStandard(ctx.part("wheelset")?.specs.frontAxle, ctx.frame.frontAxle, "front"),
  },
  {
    rule: "axle-standard",
    slots: ["wheelset", "frame"],
    run: (ctx) =>
      checkAxleStandard(ctx.part("wheelset")?.specs.rearAxle, ctx.frame.rearAxle, "rear"),
  },
  {
    rule: "tire-clearance",
    slots: ["tires", "frame"],
    run: (ctx) => checkTireClearance(ctx.part("tires")?.specs.widthMm, ctx.frame.maxTireWidthMm),
  },
  {
    rule: "tire-rim",
    slots: ["tires", "wheelset"],
    run: (ctx) => checkTireRim(ctx.part("tires")?.specs, ctx.part("wheelset")?.specs),
  },
];

/**
 * Check swapping `slot` on `bike` for `candidate` (SPEC §9): run every rule touching that slot
 * against the rest of the bike and the frame, and aggregate (incompatible > warning > unknown > ok).
 * A rule whose counterpart slot is absent from the bike is skipped (nothing to be compatible
 * with); an unidentified or unmatched counterpart gives "unknown". Never throws.
 */
export function checkSwap(
  bike: Bike,
  catalog: Catalog,
  slot: Slot,
  candidate: Component,
): SwapCheck {
  if (!isComponentOf(candidate, slot)) {
    const code: SwapCode = "candidate-slot-mismatch";
    return { status: "incompatible", code, results: [], extraParts: [] };
  }

  const ctx: SwapContext = {
    part<S extends Slot>(target: S): ComponentOf<S> | undefined {
      if (target === slot) return isComponentOf(candidate, target) ? candidate : undefined;
      const resolved = resolvePart(bike, catalog, target);
      return resolved.kind === "component" ? resolved.component : undefined;
    },
    brakes() {
      const system = this.part("shifters")?.specs.integratedBrakes;
      if (system !== undefined) return system;
      if (slot === "shifters" && shiftBrakeSystemOf(bike, catalog) !== undefined) {
        // Replacing a shift-brake system by levers only removes its calipers: brakes unknown.
        return undefined;
      }
      return this.part("brakes")?.specs;
    },
    rotors() {
      const brakes = this.brakes();
      if (bike.rotorMount === undefined) return brakes;
      // Rotors on the bike carry over when wheels or calipers change (SPEC §9).
      return { brakeType: brakes?.brakeType ?? "disc", rotorMount: bike.rotorMount };
    },
    frame: bike.constraints,
  };

  // Swapping shifters to or from a shift-brake system also changes the brakes.
  const touched: Slot[] =
    slot === "shifters" &&
    (isComponentOf(candidate, "shifters") && candidate.specs.integratedBrakes !== undefined
      ? true
      : shiftBrakeSystemOf(bike, catalog) !== undefined)
      ? ["shifters", "brakes"]
      : [slot];
  const isOnBike = (other: Slot): boolean =>
    bike.parts[other] !== undefined ||
    (other === "brakes" && (touched.includes("brakes") || ctx.brakes() !== undefined));

  const results: SwapRuleResult[] = PAIR_CHECKS.filter((check) =>
    check.slots.some((s) => s !== "frame" && touched.includes(s)),
  )
    .filter((check) => {
      const others = check.slots.filter((s): s is Slot => s !== "frame" && !touched.includes(s));
      return others.every(isOnBike);
    })
    .map((check) => ({ rule: check.rule, slots: check.slots, ...check.run(ctx) }));

  const extraParts = [...new Set(results.flatMap((result) => result.extraParts ?? []))];
  return { status: worstStatus(results.map((result) => result.status)), results, extraParts };
}
