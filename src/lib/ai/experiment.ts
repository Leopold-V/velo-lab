import type OpenAI from "openai";
import { matchBike } from "@/domain/bike-matching";
import { getBikeBuilds } from "@/lib/bike-builds";
import { getCatalog } from "@/lib/catalog";
import { describeAiError } from "./describe-error";
import { buildIdentifyMessages, parseIdentifyAnswer, toDataUrl, type InputImage } from "./identify";
import { summarizeIdentifications } from "./summarize-identifications";

/**
 * THROWAWAY (branch test/bike-recognition, never merged). Measures, on one photo:
 * 1. a closed "SRAM or Shimano?" question, with both orders to expose a first-answer bias;
 * 2. the normal identification without the model's reasoning, for speed.
 * Logs enums and names only, never free text or photo content.
 */

const NO_THINKING = { chat_template_kwargs: { enable_thinking: false } };

const question = (brands: [string, string]) => `These are photos of one road bike.
Which brand is its groupset: ${brands[0]} or ${brands[1]}?

Look at the front derailleur (above the chainrings), the crank and the brake levers:
- SRAM AXS: the front derailleur carries its own small box-shaped battery and has no cable or wire.
- Shimano: the front derailleur carries no battery; the crank has four unevenly spaced arms.

Reply with JSON only:
{"frontDerailleurVisible": true or false, "frontDerailleurBattery": true or false or null, "crankArms": integer or null, "groupset": "${brands[0]}" or "${brands[1]}" or null, "confidence": "high" or "medium" or "low"}
Use null when you cannot see it. Do not guess from what is common.`;

const pick = (value: unknown) =>
  typeof value === "boolean" || typeof value === "number" || value === null
    ? String(value)
    : typeof value === "string"
      ? value.slice(0, 12)
      : "?";

async function askGroupset(
  client: OpenAI,
  model: string,
  name: string,
  images: InputImage[],
  brands: [string, string],
  extra: Record<string, unknown>,
) {
  const start = Date.now();
  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0,
      max_tokens: 6000,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            ...images.map((image) => ({
              type: "image_url" as const,
              image_url: { url: toDataUrl(image) },
            })),
            { type: "text", text: question(brands) },
          ],
        },
      ],
      ...extra,
    });
    const answer = JSON.parse(completion.choices[0]?.message.content ?? "{}") as Record<
      string,
      unknown
    >;
    console.info(
      `round3 ${name}: ms=${Date.now() - start} out=${completion.usage?.completion_tokens} groupset=${pick(answer.groupset)}(${pick(answer.confidence)}) fdVisible=${pick(answer.frontDerailleurVisible)} battery=${pick(answer.frontDerailleurBattery)} arms=${pick(answer.crankArms)}`,
    );
  } catch (error) {
    console.error(`round3 ${name}: FAILED ${describeAiError(error)}`);
  }
}

async function identifyFast(
  client: OpenAI,
  model: string,
  name: string,
  whole: InputImage,
  details: InputImage[],
) {
  const start = Date.now();
  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0,
      max_tokens: 6000,
      response_format: { type: "json_object" },
      messages: buildIdentifyMessages({ wholeBike: whole, details, closeUps: [] }),
      ...NO_THINKING,
    });
    const parsed = parseIdentifyAnswer(completion.choices[0]?.message.content);
    const stats = `ms=${Date.now() - start} out=${completion.usage?.completion_tokens}`;
    if (!parsed.ok) return console.warn(`round3 ${name}: ${stats} INVALID`);
    const bikes = matchBike(
      { markings: parsed.markings, identifications: parsed.value },
      getBikeBuilds(),
      getCatalog(),
    );
    console.info(
      `round3 ${name}: ${stats} bike=${bikes.status}/${bikes.candidates.length} ${summarizeIdentifications(parsed.value)}`,
    );
  } catch (error) {
    console.error(`round3 ${name}: FAILED ${describeAiError(error)}`);
  }
}

export async function runRound3(
  client: OpenAI,
  model: string,
  whole: InputImage,
  details: InputImage[],
) {
  const drivetrain = details[2];
  const cockpit = details[1];
  if (!drivetrain || !cockpit) return console.warn("round3: no crops sent");
  const a: [string, string] = ["SRAM", "Shimano"];
  const b: [string, string] = ["Shimano", "SRAM"];
  await Promise.all([
    askGroupset(client, model, "ask-drivetrain-think-ab", [drivetrain], a, {}),
    askGroupset(client, model, "ask-drivetrain-think-ba", [drivetrain], b, {}),
    askGroupset(client, model, "ask-drivetrain-fast-ab", [drivetrain], a, NO_THINKING),
    askGroupset(client, model, "ask-drivetrain-fast-ba", [drivetrain], b, NO_THINKING),
    askGroupset(client, model, "ask-3photos-think-ab", [whole, drivetrain, cockpit], a, {}),
    askGroupset(client, model, "ask-3photos-think-ba", [whole, drivetrain, cockpit], b, {}),
    askGroupset(client, model, "ask-3photos-fast-ab", [whole, drivetrain, cockpit], a, NO_THINKING),
    askGroupset(client, model, "ask-3photos-fast-ba", [whole, drivetrain, cockpit], b, NO_THINKING),
    identifyFast(client, model, "identify-fast#1", whole, details),
    identifyFast(client, model, "identify-fast#2", whole, details),
  ]);
}
