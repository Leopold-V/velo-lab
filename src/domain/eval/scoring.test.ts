import { describe, expect, it } from "vitest";
import type { EvalCase, SlotTruth } from "@/domain/eval/labels";
import {
  type CaseOutcome,
  isBrandMatch,
  isModelMatch,
  normalizeName,
  scoreCase,
  scoreEvaluation,
} from "@/domain/eval/scoring";
import type { Identification, Slot } from "@/domain/identification";

function prediction(slot: Slot, overrides: Partial<Identification> = {}): Identification {
  return {
    slot,
    brand: "Shimano",
    model: "Ultegra R8100",
    modelCode: null,
    speeds: 12,
    confidence: "high",
    evidence: "test",
    ...overrides,
  };
}

const usage = { promptTokens: 100, completionTokens: 10, totalTokens: 110 };

function ok(identifications: Identification[], latencyMs = 1000): CaseOutcome {
  return { status: "ok", identifications, attempts: 1, latencyMs, usage };
}

const ultegra: SlotTruth = {
  brand: "Shimano",
  model: "Ultegra R8100",
  modelCode: "CS-R8100",
  speeds: 12,
};

const bike: EvalCase = {
  id: "bike-1",
  wholeBike: "bike-1.jpg",
  closeUps: [],
  truth: {
    cassette: ultegra,
    crankset: { brand: "Shimano", model: "Ultegra R8100", modelCode: "FC-R8100" },
    saddle: { brand: "Fizik" },
  },
};

describe("normalizeName", () => {
  it("ignores case, whitespace, punctuation and accents", () => {
    expect(normalizeName("  CS-R8100 ")).toBe("csr8100");
    expect(normalizeName("Ultegra  R8100")).toBe(normalizeName("ultegra-r8100"));
    expect(normalizeName("Fi'zi:k")).toBe("fizik");
    expect(normalizeName("Pirelli P Zéro")).toBe("pirellipzero");
  });
});

describe("isBrandMatch", () => {
  it("matches after normalisation", () => {
    expect(isBrandMatch(ultegra, prediction("cassette", { brand: "SHIMANO" }))).toBe(true);
  });

  it("fails on a different, null or missing brand", () => {
    expect(isBrandMatch(ultegra, prediction("cassette", { brand: "SRAM" }))).toBe(false);
    expect(isBrandMatch(ultegra, prediction("cassette", { brand: null }))).toBe(false);
    expect(isBrandMatch(ultegra, null)).toBe(false);
  });
});

describe("isModelMatch", () => {
  it("matches the model name after normalisation", () => {
    expect(isModelMatch(ultegra, prediction("cassette", { model: "ultegra r-8100" }))).toBe(true);
  });

  it("counts a model code match as a model match", () => {
    const p = prediction("cassette", { model: "Ultegra", modelCode: "cs r8100" });
    expect(isModelMatch(ultegra, p)).toBe(true);
  });

  it("accepts aliases listed in alsoAccept", () => {
    const truth = { ...ultegra, alsoAccept: ["Ultegra 12-speed"] };
    expect(isModelMatch(truth, prediction("cassette", { model: "Ultegra 12 speed" }))).toBe(true);
  });

  it("does not give credit for a partial name", () => {
    expect(isModelMatch(ultegra, prediction("cassette", { model: "Ultegra" }))).toBe(false);
  });

  it("never matches two nulls or empty strings", () => {
    const truth: SlotTruth = { brand: "Shimano", model: null };
    expect(isModelMatch(truth, prediction("cassette", { model: null, modelCode: null }))).toBe(
      false,
    );
    expect(isModelMatch({ brand: "X", model: "--" }, prediction("chain", { model: "" }))).toBe(
      false,
    );
  });
});

describe("scoreCase", () => {
  it("scores each labelled slot and lists unlabelled predictions", () => {
    const score = scoreCase(
      bike,
      ok([
        prediction("cassette"),
        prediction("crankset", { model: "105", modelCode: "FC-R8100" }),
        prediction("chain"),
      ]),
    );
    expect(score.slots.map((s) => [s.slot, s.brandMatch, s.modelMatch, s.speedsMatch])).toEqual([
      ["cassette", true, true, true],
      ["crankset", true, true, null],
      ["saddle", false, null, null],
    ]);
    expect(score.unlabelledSlots).toEqual(["chain"]);
    expect(score.error).toBeNull();
  });

  it("counts every slot as missed when the case failed", () => {
    const score = scoreCase(bike, { status: "error", error: "boom" });
    expect(score.slots.every((s) => !s.brandMatch && s.predicted === null)).toBe(true);
    expect(score.error).toBe("boom");
  });
});

describe("scoreEvaluation", () => {
  const second: EvalCase = {
    id: "bike-2",
    wholeBike: "bike-2.jpg",
    closeUps: [],
    truth: { cassette: ultegra, chain: { brand: "KMC", model: "X12" } },
  };

  it("aggregates overall, drivetrain and per-slot accuracy", () => {
    const score = scoreEvaluation([
      {
        evalCase: bike,
        outcome: ok([
          prediction("cassette"),
          prediction("crankset", { model: "Dura-Ace" }),
          prediction("saddle", { brand: "Fizik", confidence: "low" }),
        ]),
      },
      {
        evalCase: second,
        outcome: ok(
          [prediction("cassette", { brand: "SRAM", model: null, confidence: "medium" })],
          3000,
        ),
      },
    ]);

    // overall: brand 3/5 (cassette, crankset, saddle ✓; cassette#2, chain ✗)
    expect(score.overall.brand).toEqual({ correct: 3, total: 5, rate: 0.6 });
    // model scored on 4 slots (saddle has none): only cassette#1 ✓
    expect(score.overall.model).toEqual({ correct: 1, total: 4, rate: 0.25 });
    // drivetrain excludes the saddle: brand 2/4
    expect(score.drivetrain.brand).toEqual({ correct: 2, total: 4, rate: 0.5 });
    expect(score.perSlot.cassette?.brand).toEqual({ correct: 1, total: 2, rate: 0.5 });
    expect(score.perSlot.saddle?.model.rate).toBeNull();
    expect(score.perSlot.stem).toBeUndefined();
    expect(score.brandByConfidence.high).toEqual({ correct: 2, total: 2, rate: 1 });
    expect(score.brandByConfidence.medium).toEqual({ correct: 0, total: 1, rate: 0 });
    expect(score.brandByConfidence.low).toEqual({ correct: 1, total: 1, rate: 1 });
    expect(score.averageLatencyMs).toBe(2000);
    expect(score.tokens.totalTokens).toBe(220);
    expect(score.targets.brand).toEqual({ target: 0.85, actual: 0.5, pass: false });
    expect(score.targets.model).toEqual({ target: 0.6, actual: 0.25, pass: false });
  });

  it("passes targets when accuracy reaches them", () => {
    const score = scoreEvaluation([
      {
        evalCase: second,
        outcome: ok([prediction("cassette"), prediction("chain", { brand: "KMC", model: "X12" })]),
      },
    ]);
    expect(score.targets.brand.pass).toBe(true);
    expect(score.targets.model.pass).toBe(true);
  });

  it("includes invalid answers in latency and tokens but not errors", () => {
    const score = scoreEvaluation([
      {
        evalCase: bike,
        outcome: { status: "invalid", error: "bad", attempts: 2, latencyMs: 4000, usage },
      },
      { evalCase: second, outcome: { status: "error", error: "network" } },
    ]);
    expect(score.caseCounts).toEqual({ total: 2, ok: 0, invalid: 1, error: 1, retried: 1 });
    expect(score.averageLatencyMs).toBe(4000);
    expect(score.tokens.totalTokens).toBe(110);
    expect(score.overall.brand.rate).toBe(0);
  });

  it("handles an empty run without dividing by zero", () => {
    const score = scoreEvaluation([]);
    expect(score.overall.brand.rate).toBeNull();
    expect(score.averageLatencyMs).toBeNull();
    expect(score.targets.brand.pass).toBe(false);
  });
});
