import type { EvalCase, SlotTruth } from "@/domain/eval/labels";
import { type Confidence, type Identification, SLOTS, type Slot } from "@/domain/identification";

/**
 * Pure scoring of identification predictions against ground truth (docs/SPEC.md §12).
 */

/** MVP targets from SPEC §12, measured on visible drivetrain parts. */
export const TARGETS = { brand: 0.85, model: 0.6 } as const;

/** Drivetrain slots used for the SPEC §12 targets. */
export const DRIVETRAIN_SLOTS: readonly Slot[] = [
  "cassette",
  "chain",
  "crankset",
  "rearDerailleur",
  "frontDerailleur",
  "shifters",
];

export interface TokenCounts {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

/** What happened when identifying one case. */
export type CaseOutcome =
  /** The model answered with valid JSON. */
  | {
      status: "ok";
      identifications: Identification[];
      /** 2 when the first answer was invalid and the retry fixed it. */
      attempts: number;
      latencyMs: number;
      usage: TokenCounts;
    }
  /** The model answered, but its output stayed invalid after the retry. */
  | { status: "invalid"; error: string; attempts: number; latencyMs: number; usage: TokenCounts }
  /** The call itself failed (network, auth, unreadable photo…). */
  | { status: "error"; error: string };

export interface Ratio {
  correct: number;
  total: number;
  /** correct / total, or null when nothing was scored. */
  rate: number | null;
}

export interface SlotScore {
  slot: Slot;
  truth: SlotTruth;
  predicted: Identification | null;
  brandMatch: boolean;
  /** null when the truth has no model (not scored). */
  modelMatch: boolean | null;
  /** null when the truth has no speeds (not scored). */
  speedsMatch: boolean | null;
}

export interface CaseScore {
  caseId: string;
  status: CaseOutcome["status"];
  error: string | null;
  slots: SlotScore[];
  /** Slots the model reported that are not labelled (not scored, shown for review). */
  unlabelledSlots: Slot[];
}

export interface AccuracySummary {
  brand: Ratio;
  model: Ratio;
  speeds: Ratio;
}

export interface TargetResult {
  target: number;
  actual: number | null;
  pass: boolean;
}

export interface EvalScore {
  cases: CaseScore[];
  /** `retried`: cases whose first answer was invalid (whatever the final status). */
  caseCounts: { total: number; ok: number; invalid: number; error: number; retried: number };
  /** All visible labelled slots. */
  overall: AccuracySummary;
  /** Drivetrain slots only: the SPEC §12 targets apply here. */
  drivetrain: AccuracySummary;
  perSlot: Partial<Record<Slot, AccuracySummary>>;
  /** Brand accuracy grouped by the model's own confidence (calibration check). */
  brandByConfidence: Record<Confidence, Ratio>;
  /** Average over cases where the model answered (ok or invalid); null if none. */
  averageLatencyMs: number | null;
  tokens: TokenCounts;
  targets: { brand: TargetResult; model: TargetResult };
}

/**
 * Normalise names for comparison: case, accents, whitespace and punctuation are ignored.
 * "Ultegra R8100" → "ultegrar8100", "CS-R8100" → "csr8100".
 */
export function normalizeName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function sameName(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const left = normalizeName(a);
  return left !== "" && left === normalizeName(b);
}

export function isBrandMatch(truth: SlotTruth, predicted: Identification | null): boolean {
  return sameName(predicted?.brand, truth.brand);
}

/** Model matches if the model name (or an accepted alias) matches, or the model codes match. */
export function isModelMatch(truth: SlotTruth, predicted: Identification | null): boolean {
  if (!predicted) return false;
  const names = [truth.model, ...(truth.alsoAccept ?? [])];
  if (names.some((name) => sameName(predicted.model, name))) return true;
  return sameName(predicted.modelCode, truth.modelCode);
}

export function scoreCase(evalCase: EvalCase, outcome: CaseOutcome): CaseScore {
  const predictions = outcome.status === "ok" ? outcome.identifications : [];
  const bySlot = new Map(predictions.map((item) => [item.slot, item]));
  const labelled = SLOTS.filter((slot) => evalCase.truth[slot] !== undefined);

  const slots: SlotScore[] = labelled.flatMap((slot) => {
    const truth = evalCase.truth[slot];
    if (!truth) return [];
    const predicted = bySlot.get(slot) ?? null;
    return [
      {
        slot,
        truth,
        predicted,
        brandMatch: isBrandMatch(truth, predicted),
        modelMatch: truth.model || truth.modelCode ? isModelMatch(truth, predicted) : null,
        speedsMatch: truth.speeds === undefined ? null : predicted?.speeds === truth.speeds,
      },
    ];
  });

  return {
    caseId: evalCase.id,
    status: outcome.status,
    error: outcome.status === "ok" ? null : outcome.error,
    slots,
    unlabelledSlots: predictions
      .map((item) => item.slot)
      .filter((slot) => evalCase.truth[slot] === undefined),
  };
}

function ratio(results: readonly boolean[]): Ratio {
  const correct = results.filter(Boolean).length;
  return { correct, total: results.length, rate: results.length ? correct / results.length : null };
}

function summarize(slots: readonly SlotScore[]): AccuracySummary {
  const scored = (values: (boolean | null)[]) => values.filter((v): v is boolean => v !== null);
  return {
    brand: ratio(slots.map((s) => s.brandMatch)),
    model: ratio(scored(slots.map((s) => s.modelMatch))),
    speeds: ratio(scored(slots.map((s) => s.speedsMatch))),
  };
}

function targetResult(target: number, actual: number | null): TargetResult {
  return { target, actual, pass: actual !== null && actual >= target };
}

export function scoreEvaluation(
  results: readonly { evalCase: EvalCase; outcome: CaseOutcome }[],
): EvalScore {
  const cases = results.map(({ evalCase, outcome }) => scoreCase(evalCase, outcome));
  const allSlots = cases.flatMap((c) => c.slots);
  const drivetrainSlots = allSlots.filter((s) => DRIVETRAIN_SLOTS.includes(s.slot));

  const perSlot: Partial<Record<Slot, AccuracySummary>> = {};
  for (const slot of SLOTS) {
    const ofSlot = allSlots.filter((s) => s.slot === slot);
    if (ofSlot.length > 0) perSlot[slot] = summarize(ofSlot);
  }

  const brandByConfidence = {
    high: ratio(
      allSlots.filter((s) => s.predicted?.confidence === "high").map((s) => s.brandMatch),
    ),
    medium: ratio(
      allSlots.filter((s) => s.predicted?.confidence === "medium").map((s) => s.brandMatch),
    ),
    low: ratio(allSlots.filter((s) => s.predicted?.confidence === "low").map((s) => s.brandMatch)),
  };

  const answered = results.flatMap(({ outcome }) => (outcome.status === "error" ? [] : [outcome]));
  const tokens = answered.reduce<TokenCounts>(
    (sum, { usage }) => ({
      promptTokens: sum.promptTokens + usage.promptTokens,
      completionTokens: sum.completionTokens + usage.completionTokens,
      totalTokens: sum.totalTokens + usage.totalTokens,
    }),
    { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
  );
  const averageLatencyMs = answered.length
    ? answered.reduce((sum, { latencyMs }) => sum + latencyMs, 0) / answered.length
    : null;

  const drivetrain = summarize(drivetrainSlots);
  const count = (status: CaseOutcome["status"]) => cases.filter((c) => c.status === status).length;

  return {
    cases,
    caseCounts: {
      total: cases.length,
      ok: count("ok"),
      invalid: count("invalid"),
      error: count("error"),
      retried: answered.filter(({ attempts }) => attempts > 1).length,
    },
    overall: summarize(allSlots),
    drivetrain,
    perSlot,
    brandByConfidence,
    averageLatencyMs,
    tokens,
    targets: {
      brand: targetResult(TARGETS.brand, drivetrain.brand.rate),
      model: targetResult(TARGETS.model, drivetrain.model.rate),
    },
  };
}
