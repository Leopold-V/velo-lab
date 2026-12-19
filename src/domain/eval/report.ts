import type { AccuracySummary, EvalScore, Ratio, TargetResult } from "@/domain/eval/scoring";

/**
 * Pure formatting of an evaluation score for the terminal and for Markdown reports.
 */

export interface RunInfo {
  model: string;
  promptVersion: string;
  startedAt: string;
}

export function formatRatio(ratio: Ratio): string {
  if (ratio.rate === null) return "–";
  return `${(ratio.rate * 100).toFixed(0)}% (${ratio.correct}/${ratio.total})`;
}

function formatTarget(name: string, result: TargetResult): string {
  const actual = result.actual === null ? "no data" : `${(result.actual * 100).toFixed(0)}%`;
  const target = `${(result.target * 100).toFixed(0)}%`;
  return `${result.pass ? "PASS" : "FAIL"}  ${name} accuracy on drivetrain parts: ${actual} (target ≥ ${target})`;
}

function formatLatency(ms: number | null): string {
  return ms === null ? "–" : `${(ms / 1000).toFixed(1)} s`;
}

/** Render rows as a fixed-width text table. */
export function textTable(header: readonly string[], rows: readonly (readonly string[])[]): string {
  const widths = header.map((cell, i) =>
    Math.max(cell.length, ...rows.map((row) => (row[i] ?? "").length)),
  );
  const line = (cells: readonly string[]) =>
    cells
      .map((cell, i) => cell.padEnd(widths[i] ?? 0))
      .join("  ")
      .trimEnd();
  return [line(header), line(widths.map((w) => "-".repeat(w))), ...rows.map(line)].join("\n");
}

function markdownTable(header: readonly string[], rows: readonly (readonly string[])[]): string {
  const escape = (cell: string) => cell.replace(/\|/g, "\\|");
  const line = (cells: readonly string[]) => `| ${cells.map(escape).join(" | ")} |`;
  return [line(header), line(header.map(() => "---")), ...rows.map(line)].join("\n");
}

function summaryRows(score: EvalScore): string[][] {
  const row = (label: string, summary: AccuracySummary) => [
    label,
    formatRatio(summary.brand),
    formatRatio(summary.model),
    formatRatio(summary.speeds),
  ];
  return [
    row("Drivetrain (targets)", score.drivetrain),
    row("All visible slots", score.overall),
    ...Object.entries(score.perSlot).map(([slot, summary]) => row(`  ${slot}`, summary)),
  ];
}

const SUMMARY_HEADER = ["Slots", "Brand", "Model", "Speeds"] as const;

function generalLines(score: EvalScore, run: RunInfo): string[] {
  const { caseCounts, tokens } = score;
  return [
    `Model: ${run.model}`,
    `Prompt version: ${run.promptVersion}`,
    `Cases: ${caseCounts.total} (${caseCounts.ok} ok, ${caseCounts.invalid} invalid answer, ${caseCounts.error} error; ${caseCounts.retried} needed a retry)`,
    `Average latency: ${formatLatency(score.averageLatencyMs)}`,
    `Tokens: ${tokens.totalTokens} total (${tokens.promptTokens} prompt, ${tokens.completionTokens} completion)`,
  ];
}

function confidenceRows(score: EvalScore): string[][] {
  return (["high", "medium", "low"] as const).map((level) => [
    level,
    formatRatio(score.brandByConfidence[level]),
  ]);
}

function mismatchRows(score: EvalScore): string[][] {
  return score.cases.flatMap((c) =>
    c.slots
      .filter((s) => !s.brandMatch || s.modelMatch === false || s.speedsMatch === false)
      .map((s) => [
        c.caseId,
        s.slot,
        [s.truth.brand, s.truth.model ?? s.truth.modelCode ?? "?", s.truth.speeds ?? ""]
          .filter((v) => v !== "")
          .join(" · "),
        s.predicted
          ? [
              s.predicted.brand ?? "null",
              s.predicted.model ?? s.predicted.modelCode ?? "null",
              s.predicted.speeds ?? "",
              `(${s.predicted.confidence})`,
            ]
              .filter((v) => v !== "")
              .join(" · ")
          : "not reported",
      ]),
  );
}

function failedCaseLines(score: EvalScore): string[] {
  return score.cases
    .filter((c) => c.status !== "ok")
    .map((c) => `- ${c.caseId}: ${c.status} – ${c.error ?? "unknown error"}`);
}

/** Summary printed at the end of `npm run eval`. */
export function formatConsoleReport(score: EvalScore, run: RunInfo): string {
  const failed = failedCaseLines(score);
  return [
    ...generalLines(score, run),
    "",
    textTable(SUMMARY_HEADER, summaryRows(score)),
    "",
    "Brand accuracy by the model's own confidence:",
    textTable(["Confidence", "Brand"], confidenceRows(score)),
    "",
    ...(failed.length ? ["Failed cases:", ...failed, ""] : []),
    formatTarget("Brand", score.targets.brand),
    formatTarget("Model", score.targets.model),
  ].join("\n");
}

/** Markdown report written to eval/results/<timestamp>/report.md. */
export function formatMarkdownReport(score: EvalScore, run: RunInfo): string {
  const failed = failedCaseLines(score);
  const mismatches = mismatchRows(score);
  return [
    `# Identification eval – ${run.startedAt}`,
    "",
    ...generalLines(score, run).map((line) => `- ${line}`),
    "",
    "## Targets (docs/SPEC.md §12)",
    "",
    `- ${formatTarget("Brand", score.targets.brand)}`,
    `- ${formatTarget("Model", score.targets.model)}`,
    "",
    "## Accuracy",
    "",
    markdownTable(SUMMARY_HEADER, summaryRows(score)),
    "",
    "## Brand accuracy by confidence",
    "",
    markdownTable(["Confidence", "Brand"], confidenceRows(score)),
    "",
    "## Mismatches",
    "",
    mismatches.length
      ? markdownTable(["Case", "Slot", "Expected", "Predicted"], mismatches)
      : "None.",
    "",
    ...(failed.length ? ["## Failed cases", "", ...failed, ""] : []),
  ].join("\n");
}
