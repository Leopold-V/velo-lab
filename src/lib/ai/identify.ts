import "server-only";

import type {
  ChatCompletion,
  ChatCompletionContentPart,
  ChatCompletionCreateParamsNonStreaming,
  ChatCompletionMessageParam,
} from "openai/resources/chat/completions";
import { z } from "zod";
import {
  type Identification,
  identificationResponseSchema,
  type RotorObservation,
} from "@/domain/identification";
import { getTokenFactoryClient } from "@/lib/ai/client";
import {
  DETAIL_CROP_AREAS,
  IDENTIFY_SYSTEM_PROMPT,
  buildIdentifyRetryText,
  buildIdentifyUserText,
  type PromptImageDescription,
} from "@/lib/ai/prompts/identify";
import { getServerEnv } from "@/lib/env";

/**
 * Component identification with the vision model (docs/SPEC.md §8.1).
 * Server-only: never import this module from a client component.
 * Photo content is never logged here.
 */

export const MAX_CLOSE_UPS = 6;

const inputImageSchema = z.object({
  /** Raw bytes, already resized and stripped of metadata by the caller. */
  data: z.instanceof(Uint8Array).refine((bytes) => bytes.byteLength > 0, "Image is empty"),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});
export type InputImage = z.infer<typeof inputImageSchema>;

export const identifyImagesSchema = z.object({
  wholeBike: inputImageSchema,
  /** Enlarged crops of the whole-bike photo, in DETAIL_CROP_AREAS order. */
  details: z.array(inputImageSchema).max(DETAIL_CROP_AREAS.length).default([]),
  closeUps: z.array(inputImageSchema).max(MAX_CLOSE_UPS).default([]),
});
export type IdentifyImages = z.input<typeof identifyImagesSchema>;

/** The minimal slice of the OpenAI client we use, so tests can pass a mock. */
export interface ChatCompletionsClient {
  chat: {
    completions: {
      create(body: ChatCompletionCreateParamsNonStreaming): Promise<ChatCompletion>;
    };
  };
}

export interface IdentifyOptions {
  /** Model id; defaults to NEBIUS_VISION_MODEL. */
  model?: string;
  /** Defaults to the shared Token Factory client. */
  client?: ChatCompletionsClient;
  /** Defaults to 0 for reproducible results. */
  temperature?: number;
  /** Injected clock for tests. */
  now?: () => number;
  /**
   * Set when the single photo is a close-up rather than the whole bike: the prompt then
   * describes it as a close-up of this focus (e.g. "the cassette") instead of the whole bike.
   */
  closeUpFocus?: string;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

interface IdentifyResultBase {
  model: string;
  /** 1 or 2 (one retry after an invalid answer). */
  attempts: number;
  /** Wall-clock time for all attempts, in milliseconds. */
  latencyMs: number;
  /** Summed over attempts. Missing usage from the API counts as 0. */
  usage: TokenUsage;
}

export type IdentifyResult =
  | (IdentifyResultBase & {
      ok: true;
      identifications: Identification[];
      /** What the photo shows about the disc rotors (no slot of their own). */
      rotorMount?: RotorObservation;
      /** Text read on the bike. May hold anything visible: never log it. */
      markings: string[];
    })
  | (IdentifyResultBase & { ok: false; identifications: []; error: string });

const MAX_ATTEMPTS = 2;
/** Cap on how much of an invalid answer we echo back to the model. */
const MAX_ECHOED_ANSWER_CHARS = 4000;

export function toDataUrl(image: InputImage): string {
  return `data:${image.mimeType};base64,${Buffer.from(image.data).toString("base64")}`;
}

export function buildIdentifyMessages(
  images: IdentifyImages,
  closeUpFocus?: string,
): ChatCompletionMessageParam[] {
  const { wholeBike, details, closeUps } = identifyImagesSchema.parse(images);
  const ordered = [wholeBike, ...details, ...closeUps];
  const descriptions: PromptImageDescription[] = ordered.map((_, i) => {
    const index = i + 1;
    if (i === 0) {
      return closeUpFocus
        ? { index, kind: "closeUp", focus: closeUpFocus }
        : { index, kind: "wholeBike" };
    }
    return i <= details.length
      ? { index, kind: "detail", focus: DETAIL_CROP_AREAS[i - 1] }
      : { index, kind: "closeUp" };
  });
  const content: ChatCompletionContentPart[] = [
    { type: "text", text: buildIdentifyUserText(descriptions) },
    ...ordered.map((image): ChatCompletionContentPart => ({
      type: "image_url",
      image_url: { url: toDataUrl(image) },
    })),
  ];
  return [
    { role: "system", content: IDENTIFY_SYSTEM_PROMPT },
    { role: "user", content },
  ];
}

type ParseOutcome =
  | { ok: true; value: Identification[]; rotorMount?: RotorObservation; markings: string[] }
  | { ok: false; error: string };

/** Strip Markdown code fences some models add despite instructions. */
function stripCodeFences(text: string): string {
  const match = /^\s*```(?:json)?\s*([\s\S]*?)\s*```\s*$/i.exec(text);
  return match?.[1] ?? text;
}

export function parseIdentifyAnswer(content: string | null | undefined): ParseOutcome {
  if (!content || content.trim() === "") return { ok: false, error: "The answer was empty." };
  let json: unknown;
  try {
    json = JSON.parse(stripCodeFences(content));
  } catch {
    return { ok: false, error: "The answer was not valid JSON." };
  }
  const result = identificationResponseSchema.safeParse(json);
  if (!result.success) return { ok: false, error: z.prettifyError(result.error) };
  const { identifications, rotorMount, markings } = result.data;
  return { ok: true, value: identifications, rotorMount, markings };
}

function addUsage(total: TokenUsage, completion: ChatCompletion): TokenUsage {
  const usage = completion.usage;
  if (!usage) return total;
  return {
    promptTokens: total.promptTokens + usage.prompt_tokens,
    completionTokens: total.completionTokens + usage.completion_tokens,
    totalTokens: total.totalTokens + usage.total_tokens,
  };
}

/**
 * Identify bike components from 1 whole-bike photo and 0–6 close-ups.
 * Invalid model output is retried once with the validation error; after that the result has
 * `ok: false` (it does not throw). API/network errors (auth, rate limit, outage) do throw.
 */
export async function identifyComponents(
  images: IdentifyImages,
  options: IdentifyOptions = {},
): Promise<IdentifyResult> {
  const model = options.model ?? getServerEnv().NEBIUS_VISION_MODEL;
  const client = options.client ?? getTokenFactoryClient();
  const now = options.now ?? Date.now;
  const messages = buildIdentifyMessages(images, options.closeUpFocus);

  const start = now();
  let usage: TokenUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
  let lastError = "No attempt was made.";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const completion = await client.chat.completions.create({
      model,
      messages,
      temperature: options.temperature ?? 0,
      response_format: { type: "json_object" },
    });
    usage = addUsage(usage, completion);

    const message = completion.choices[0]?.message;
    const content = message?.content;
    const outcome: ParseOutcome = message?.refusal
      ? { ok: false, error: "The model refused to answer." }
      : parseIdentifyAnswer(content);

    if (outcome.ok) {
      return {
        ok: true,
        identifications: outcome.value,
        rotorMount: outcome.rotorMount,
        markings: outcome.markings,
        model,
        attempts: attempt,
        latencyMs: now() - start,
        usage,
      };
    }

    lastError = outcome.error;
    messages.push(
      { role: "assistant", content: (content ?? "").slice(0, MAX_ECHOED_ANSWER_CHARS) },
      { role: "user", content: buildIdentifyRetryText(outcome.error) },
    );
  }

  return {
    ok: false,
    identifications: [],
    error: lastError,
    model,
    attempts: MAX_ATTEMPTS,
    latencyMs: now() - start,
    usage,
  };
}
