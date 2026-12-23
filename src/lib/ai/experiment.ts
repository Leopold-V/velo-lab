import type OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { SLOTS, type Identification } from "@/domain/identification";
import { describeAiError } from "./describe-error";
import { buildIdentifyMessages, parseIdentifyAnswer, toDataUrl, type InputImage } from "./identify";
import { summarizeIdentifications } from "./summarize-identifications";

/**
 * THROWAWAY (branch test/identify-variants, never merged). Round 2: does sending crops of the
 * full-resolution photo help, and how stable are the answers? Each variant runs several times.
 * No photo content or free text is logged, only which of a few expected bike words were read.
 */

const READ_FIRST_PROMPT = `You are an expert road-bike mechanic. Photo 1 shows a whole bike. The next photos are enlarged, overlapping crops of photo 1 (top left, top right, bottom left, bottom right): use them to read small text.

First read every marking on the bike itself: frame, rims, tire sidewalls, crank, derailleurs, levers, saddle. Text may be rotated, curved or upside down. Then identify the components from those markings and from distinctive shapes.

Output one JSON object only:
{"markings":["exact text (where)"],"identifications":[{"slot":"...","evidence":"marking or shape","brand":"..." or null,"model":"..." or null,"modelCode":null,"speeds":null,"confidence":"high"|"medium"|"low","position":{"x":0.0,"y":0.0}}]}

Rules:
- "high" only when you quote a marking that names the brand or model. "medium" when a distinctive shape supports it: say which. "low" for a guess. If two brands are equally plausible, use null.
- Do not fall back on the most common brand. Compare the shapes: SRAM AXS derailleurs carry their own small battery on the derailleur; Shimano Di2 derailleurs have no battery on them.
- Allowed slots: ${SLOTS.join(", ")}. One entry per visible slot.
- x and y are fractions of the width and height of photo 1.
- Never give weights or prices.`;

const EXPECTED_WORDS = ["canyon", "ultimate", "schwalbe", "elite", "sram", "rival", "wahoo"];
const DEEPSEEK = "deepseek-ai/DeepSeek-V4.1-Flash-1017";

interface Variant {
  name: string;
  model?: string;
  prompt: "current" | "read-first";
  tiles: boolean;
  runs: number;
}

const VARIANTS: Variant[] = [
  { name: "whole-current", prompt: "current", tiles: false, runs: 2 },
  { name: "tiles-current", prompt: "current", tiles: true, runs: 3 },
  { name: "tiles-read-first", prompt: "read-first", tiles: true, runs: 3 },
  {
    name: "deepseek-tiles-read-first",
    model: DEEPSEEK,
    prompt: "read-first",
    tiles: true,
    runs: 2,
  },
];

function extractJson(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return start >= 0 && end > start ? text.slice(start, end + 1) : text;
}

async function runVariant(
  client: OpenAI,
  defaultModel: string,
  whole: InputImage,
  tiles: InputImage[],
  variant: Variant,
  run: number,
): Promise<Identification[]> {
  const name = `${variant.name}#${run}`;
  const closeUps = variant.tiles ? tiles : [];
  const messages: ChatCompletionMessageParam[] =
    variant.prompt === "current"
      ? buildIdentifyMessages({ wholeBike: whole, closeUps })
      : [
          {
            role: "user",
            content: [
              ...[whole, ...closeUps].map((image) => ({
                type: "image_url" as const,
                image_url: { url: toDataUrl(image) },
              })),
              { type: "text", text: READ_FIRST_PROMPT },
            ],
          },
        ];
  const start = Date.now();
  try {
    const completion = await client.chat.completions.create({
      model: variant.model ?? defaultModel,
      messages,
      max_tokens: 16_000,
      temperature: 0,
      response_format: { type: "json_object" },
    });
    const text = completion.choices[0]?.message.content ?? "";
    const read = EXPECTED_WORDS.filter((word) => text.toLowerCase().includes(word));
    const stats = `images=${1 + closeUps.length} ms=${Date.now() - start} in=${completion.usage?.prompt_tokens} out=${completion.usage?.completion_tokens} finish=${completion.choices[0]?.finish_reason} words=${read.join(",") || "none"}`;
    const parsed = parseIdentifyAnswer(extractJson(text));
    if (!parsed.ok) {
      const reason = parsed.error.replace(/\s+/g, " ").slice(0, 200);
      console.warn(`round2 ${name}: ${stats} INVALID ${reason}`);
      return [];
    }
    console.info(`round2 ${name}: ${stats} ${summarizeIdentifications(parsed.value)}`);
    return parsed.value;
  } catch (error) {
    console.error(`round2 ${name}: FAILED ${describeAiError(error)}`);
    return [];
  }
}

/** Run everything in parallel; show the first usable "tiles-read-first" answer on screen. */
export async function runIdentifyExperiment(
  client: OpenAI,
  model: string,
  whole: InputImage,
  tiles: InputImage[],
): Promise<Identification[]> {
  const jobs = VARIANTS.flatMap((variant) =>
    Array.from({ length: variant.runs }, (_, i) => ({ variant, run: i + 1 })),
  );
  const answers = await Promise.all(
    jobs.map(async ({ variant, run }) => ({
      variant,
      items: await runVariant(client, model, whole, tiles, variant, run),
    })),
  );
  const usable = answers.filter((answer) => answer.items.length > 0);
  return (usable.find((a) => a.variant.name === "tiles-read-first") ?? usable[0])?.items ?? [];
}
