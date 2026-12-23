/**
 * `npm run eval` – measure how well the vision model identifies bike components.
 * Step-by-step guide: eval/README.md. Spec: docs/SPEC.md §12.
 *
 * Usage:
 *   npm run eval
 *   npm run eval -- --model <model-id>   # compare another Token Factory model
 *
 * Photos are resized and stripped of metadata in memory before upload. Photo content is never
 * logged or written to the results folder.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { type EvalCase, type EvalLabels, evalLabelsSchema } from "@/domain/eval/labels";
import { type RunInfo, formatConsoleReport, formatMarkdownReport } from "@/domain/eval/report";
import { type CaseOutcome, scoreEvaluation } from "@/domain/eval/scoring";
import { createTokenFactoryClient } from "@/lib/ai/client";
import { type InputImage, identifyComponents } from "@/lib/ai/identify";
import { IDENTIFY_PROMPT_VERSION } from "@/lib/ai/prompts/identify";
import { type VisionEnv, getVisionEnv } from "@/lib/env";

const ROOT = path.resolve(import.meta.dirname, "..");
const EVAL_DIR = path.join(ROOT, "eval");
const PHOTOS_DIR = path.join(EVAL_DIR, "photos");
const LABELS_FILE = path.join(EVAL_DIR, "labels.json");
const RESULTS_DIR = path.join(EVAL_DIR, "results");
const MAX_LONG_EDGE_PX = 1280;
const JPEG_QUALITY = 80;

const HELP = `Measure how well the vision model identifies bike components.

Usage:
  npm run eval                         use NEBIUS_VISION_MODEL from .env.local
  npm run eval -- --model <model-id>   try another Token Factory model

Guide: eval/README.md`;

/** A problem the user can fix: printed without a stack trace. */
class FriendlyError extends Error {}

function loadEnvFiles(): void {
  // Same files as Next.js; variables already set in the shell win.
  for (const file of [".env.local", ".env"]) {
    const fullPath = path.join(ROOT, file);
    if (existsSync(fullPath)) process.loadEnvFile(fullPath);
  }
}

function readVisionEnv(): VisionEnv {
  try {
    return getVisionEnv();
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    throw new FriendlyError(
      [
        "The Token Factory settings are missing.",
        "",
        details,
        "",
        "To fix it:",
        "  1. Copy .env.example to .env.local (if you haven't yet).",
        "  2. In .env.local, set NEBIUS_API_KEY (from https://tokenfactory.nebius.com/project/api-keys)",
        "     and NEBIUS_VISION_MODEL (the exact model id from the Token Factory model list).",
        "  3. Run `npm run eval` again.",
      ].join("\n"),
    );
  }
}

async function readLabels(): Promise<EvalLabels> {
  if (!existsSync(LABELS_FILE)) {
    throw new FriendlyError(
      [
        "eval/labels.json was not found.",
        "",
        "To fix it:",
        "  1. Copy eval/labels.example.json to eval/labels.json.",
        "  2. Put your photos in eval/photos/ and describe them in eval/labels.json.",
        "See eval/README.md for the full guide.",
      ].join("\n"),
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(await readFile(LABELS_FILE, "utf8"));
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    throw new FriendlyError(`eval/labels.json is not valid JSON:\n${details}`);
  }
  const result = evalLabelsSchema.safeParse(json);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new FriendlyError(`eval/labels.json has problems:\n${problems}\nSee eval/README.md.`);
  }
  return result.data;
}

function checkPhotosExist(labels: EvalLabels): void {
  const missing = labels.cases.flatMap((c) =>
    [c.wholeBike, ...c.closeUps]
      .filter((file) => !existsSync(path.join(PHOTOS_DIR, file)))
      .map((file) => `  - ${c.id}: eval/photos/${file}`),
  );
  if (missing.length > 0) {
    throw new FriendlyError(
      `Some photos listed in eval/labels.json are missing:\n${missing.join("\n")}`,
    );
  }
}

/** Same as the app (src/lib/photo.ts): four overlapping crops of the full-resolution photo. */
async function prepareDetailCrops(file: string): Promise<InputImage[]> {
  const { data, info } = await sharp(path.join(PHOTOS_DIR, file))
    .rotate()
    .toBuffer({ resolveWithObject: true });
  if (Math.max(info.width, info.height) <= MAX_LONG_EDGE_PX) return [];
  const width = Math.round(info.width * 0.56);
  const height = Math.round(info.height * 0.56);
  const corners = [0, info.height - height].flatMap((top) =>
    [0, info.width - width].map((left) => ({ left, top, width, height })),
  );
  return Promise.all(
    corners.map(async (corner) => {
      const crop = await sharp(data)
        .extract(corner)
        .resize({
          width: MAX_LONG_EDGE_PX,
          height: MAX_LONG_EDGE_PX,
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({ quality: JPEG_QUALITY })
        .toBuffer();
      return { data: new Uint8Array(crop), mimeType: "image/jpeg" as const };
    }),
  );
}

/** Resize to the app's size, JPEG, metadata stripped (sharp drops EXIF/GPS by default). */
async function preparePhoto(file: string): Promise<InputImage> {
  const data = await sharp(path.join(PHOTOS_DIR, file))
    .rotate() // apply the EXIF orientation before metadata is dropped
    .resize({
      width: MAX_LONG_EDGE_PX,
      height: MAX_LONG_EDGE_PX,
      fit: "inside",
      withoutEnlargement: true,
    })
    .jpeg({ quality: JPEG_QUALITY })
    .toBuffer();
  return { data: new Uint8Array(data), mimeType: "image/jpeg" };
}

async function runCase(
  evalCase: EvalCase,
  model: string,
  client: ReturnType<typeof createTokenFactoryClient>,
): Promise<CaseOutcome> {
  try {
    const [wholeBike, ...closeUps] = await Promise.all(
      [evalCase.wholeBike, ...evalCase.closeUps].map(preparePhoto),
    );
    if (!wholeBike) throw new Error("No whole-bike photo");
    const details = await prepareDetailCrops(evalCase.wholeBike);
    const result = await identifyComponents({ wholeBike, details, closeUps }, { client, model });
    return result.ok
      ? {
          status: "ok",
          identifications: result.identifications,
          attempts: result.attempts,
          latencyMs: result.latencyMs,
          usage: result.usage,
        }
      : {
          status: "invalid",
          error: result.error,
          attempts: result.attempts,
          latencyMs: result.latencyMs,
          usage: result.usage,
        };
  } catch (error) {
    // Only the error message: never the request body (it contains the photos).
    const message = error instanceof Error ? error.message : String(error);
    return { status: "error", error: message.slice(0, 500) };
  }
}

function describeOutcome(outcome: CaseOutcome): string {
  switch (outcome.status) {
    case "ok":
      return `ok, ${outcome.identifications.length} parts, ${(outcome.latencyMs / 1000).toFixed(1)} s${outcome.attempts > 1 ? " (after a retry)" : ""}`;
    case "invalid":
      return `invalid answer after retry (${outcome.error.split("\n")[0]})`;
    case "error":
      return `error: ${outcome.error.split("\n")[0]}`;
  }
}

async function main(): Promise<void> {
  let values: { model?: string; help?: boolean };
  try {
    ({ values } = parseArgs({
      options: { model: { type: "string" }, help: { type: "boolean", short: "h" } },
    }));
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    throw new FriendlyError(`${details}\n\n${HELP}`);
  }
  if (values.help) {
    console.log(HELP);
    return;
  }

  loadEnvFiles();
  const env = readVisionEnv();
  const labels = await readLabels();
  checkPhotosExist(labels);

  const model = values.model?.trim() || env.NEBIUS_VISION_MODEL;
  const client = createTokenFactoryClient(env);
  const run: RunInfo = {
    model,
    promptVersion: IDENTIFY_PROMPT_VERSION,
    startedAt: new Date().toISOString(),
  };

  console.log(`Evaluating ${labels.cases.length} case(s) with ${model}…\n`);
  const results: { evalCase: EvalCase; outcome: CaseOutcome }[] = [];
  for (const [i, evalCase] of labels.cases.entries()) {
    const outcome = await runCase(evalCase, model, client);
    console.log(`[${i + 1}/${labels.cases.length}] ${evalCase.id}: ${describeOutcome(outcome)}`);
    results.push({ evalCase, outcome });
  }

  const score = scoreEvaluation(results);
  console.log(`\n${formatConsoleReport(score, run)}\n`);

  const folder = path.join(RESULTS_DIR, run.startedAt.replace(/[:.]/g, "-"));
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, "report.json"), `${JSON.stringify({ run, score }, null, 2)}\n`);
  await writeFile(path.join(folder, "report.md"), formatMarkdownReport(score, run));
  console.log(`Report saved to ${path.relative(ROOT, folder)}/ (report.md and report.json).`);
}

main().catch((error: unknown) => {
  if (error instanceof FriendlyError) {
    console.error(`\n${error.message}\n`);
  } else {
    console.error(error instanceof Error ? `\nUnexpected error: ${error.message}\n` : error);
  }
  process.exitCode = 1;
});
