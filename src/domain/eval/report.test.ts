import { describe, expect, it } from "vitest";
import type { EvalCase } from "@/domain/eval/labels";
import {
  formatConsoleReport,
  formatMarkdownReport,
  formatRatio,
  textTable,
} from "@/domain/eval/report";
import { scoreEvaluation } from "@/domain/eval/scoring";

const run = { model: "vlm-test", promptVersion: "v1", startedAt: "2026-12-19T10:00:00.000Z" };

const evalCase: EvalCase = {
  id: "bike-1",
  wholeBike: "bike-1.jpg",
  closeUps: [],
  truth: {
    cassette: { brand: "Shimano", model: "105 R7100", speeds: 12 },
    chain: { brand: "KMC", model: "X12" },
  },
};

const score = scoreEvaluation([
  {
    evalCase,
    outcome: {
      status: "ok",
      attempts: 1,
      latencyMs: 12_345,
      usage: { promptTokens: 900, completionTokens: 100, totalTokens: 1000 },
      identifications: [
        {
          slot: "cassette",
          brand: "Shimano",
          model: "105 R7100",
          modelCode: null,
          speeds: 12,
          confidence: "high",
          evidence: "",
        },
      ],
    },
  },
]);

describe("formatRatio", () => {
  it("shows a percentage with counts, or a dash without data", () => {
    expect(formatRatio({ correct: 2, total: 3, rate: 2 / 3 })).toBe("67% (2/3)");
    expect(formatRatio({ correct: 0, total: 0, rate: null })).toBe("–");
  });
});

describe("textTable", () => {
  it("pads columns to the widest cell", () => {
    expect(textTable(["A", "Bee"], [["long", "x"]])).toBe("A     Bee\n----  ---\nlong  x");
  });
});

describe("formatConsoleReport", () => {
  it("includes model, latency, tokens and pass/fail lines", () => {
    const text = formatConsoleReport(score, run);
    expect(text).toContain("Model: vlm-test");
    expect(text).toContain("Average latency: 12.3 s");
    expect(text).toContain("Tokens: 1000 total");
    expect(text).toContain("FAIL  Brand accuracy on drivetrain parts: 50% (target ≥ 85%)");
  });
});

describe("formatMarkdownReport", () => {
  it("lists mismatches with expected and predicted values", () => {
    const md = formatMarkdownReport(score, run);
    expect(md).toContain("# Identification eval – 2026-12-19T10:00:00.000Z");
    expect(md).toContain("| bike-1 | chain | KMC · X12 | not reported |");
    expect(md).not.toContain("| bike-1 | cassette |");
  });
});
