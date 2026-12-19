import { resolvePart } from "@/domain/bike-parts";
import type { Bike, Catalog, Component, Slot } from "@/domain/schemas";
import { SLOTS } from "@/domain/schemas";

export interface BikeTotals {
  /** Identified parts + the user-entered frame weight when present. */
  weightGrams: number;
  /** Sum of msrpEur of identified parts that have one. */
  valueEur: number;
  identifiedCount: number;
  /** On the bike but unidentified (or not in the catalog): excluded from totals. */
  unidentifiedSlots: Slot[];
  /** Identified but without msrp: counted in weight, not in value. */
  unpricedSlots: Slot[];
  includesFrameWeight: boolean;
}

/** Round to a fixed number of decimals, without float noise or negative zero. */
function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

/** Weights are rounded to 0.1 g and money to the cent. */
const roundGrams = (grams: number) => round(grams, 1);
const roundEur = (eur: number) => round(eur, 2);

/** Totals for the garage summary bar (SPEC §6.2). */
export function computeBikeTotals(bike: Bike, catalog: Catalog): BikeTotals {
  let weightGrams = bike.frameWeightGrams ?? 0;
  let valueEur = 0;
  let identifiedCount = 0;
  const unidentifiedSlots: Slot[] = [];
  const unpricedSlots: Slot[] = [];

  for (const slot of SLOTS) {
    const resolved = resolvePart(bike, catalog, slot);
    // "included": brakes weighed and priced with the shift-brake system in the shifters slot.
    if (resolved.kind === "absent" || resolved.kind === "included") continue;
    // Manual parts have no known weight: excluded from totals, never estimated.
    if (resolved.kind === "unknown" || resolved.kind === "manual") {
      unidentifiedSlots.push(slot);
      continue;
    }
    identifiedCount += 1;
    weightGrams += resolved.component.weightGrams;
    if (resolved.component.msrpEur === undefined) unpricedSlots.push(slot);
    else valueEur += resolved.component.msrpEur;
  }

  return {
    weightGrams: roundGrams(weightGrams),
    valueEur: roundEur(valueEur),
    identifiedCount,
    unidentifiedSlots,
    unpricedSlots,
    includesFrameWeight: bike.frameWeightGrams !== undefined,
  };
}

export interface SwapDelta {
  /** candidate − current (negative = lighter). Null if the current part is unknown. */
  weightDeltaGrams: number | null;
  /** candidate msrp − current msrp. Null if either msrp is missing. */
  priceDeltaEur: number | null;
  /** What the rider pays for the swap: the candidate's msrp. Null if missing. */
  swapCostEur: number | null;
  /**
   * swapCostEur / grams saved. Null when nothing is saved (same weight or heavier), or when the
   * cost or the weight delta is unknown.
   */
  eurPerGramSaved: number | null;
}

/** Weight and price change when replacing `current` (undefined = unknown part) by `candidate`. */
export function computeSwapDelta(current: Component | undefined, candidate: Component): SwapDelta {
  const weightDeltaGrams =
    current === undefined ? null : roundGrams(candidate.weightGrams - current.weightGrams);
  const swapCostEur = candidate.msrpEur ?? null;
  const priceDeltaEur =
    current?.msrpEur === undefined || swapCostEur === null
      ? null
      : roundEur(swapCostEur - current.msrpEur);
  const gramsSaved = weightDeltaGrams === null ? null : -weightDeltaGrams;
  const eurPerGramSaved =
    gramsSaved !== null && gramsSaved > 0 && swapCostEur !== null ? swapCostEur / gramsSaved : null;

  return { weightDeltaGrams, priceDeltaEur, swapCostEur, eurPerGramSaved };
}
