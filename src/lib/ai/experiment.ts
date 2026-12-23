import type OpenAI from "openai";
import type { ChatCompletionMessageParam } from "openai/resources/chat/completions";
import { SLOTS, type Identification } from "@/domain/identification";
import { describeAiError } from "./describe-error";
import { buildIdentifyMessages, parseIdentifyAnswer, toDataUrl, type InputImage } from "./identify";
import { summarizeIdentifications } from "./summarize-identifications";

/**
 * THROWAWAY (branch test/identify-variants, never merged): runs several ways of asking on the same
 * photo and logs one comparable line per variant. No photo content or free text is logged.
 */

const EVIDENCE_FIRST_PROMPT = `You are an expert road-bike mechanic. Look at the photo and name the bike's components.

Work in this order:
1. Read every marking on the bike itself: frame, rims, tire sidewalls, crank, derailleurs, levers, saddle. Text may be rotated, curved or upside down.
2. Recognise unmarked parts by their shape: battery on the derailleur, lever hoods, chainring and crank design.
3. Name the brand, and the model or group when you can. The rider corrects mistakes afterwards, so a likely answer with "low" confidence is useful; an empty one is not.

Then output one JSON object:
{"identifications":[{"slot":"...","evidence":"what you read or recognised","brand":"..." or null,"model":"..." or null,"modelCode":null,"speeds":null,"confidence":"high"|"medium"|"low","position":{"x":0.0,"y":0.0}}]}

Allowed slots: ${SLOTS.join(", ")}. One entry per visible slot. x and y are fractions of the image width and height. Fill modelCode only when it is printed on the part. Never give weights or prices.`;

const READ_PROMPT = `You are an expert road-bike mechanic. List every marking you can read on this bike (they may be rotated or curved: frame, rims, tire sidewalls, crank, derailleurs, levers, saddle). Then, for each visible component, say the most likely brand and model or groupset and why, and roughly where it is in the photo as fractions of width and height. Ignore everything that is not the bike.`;

const NO_THINKING = { chat_template_kwargs: { enable_thinking: false } };

interface Variant {
  name: string;
  model?: string;
  prompt: "current" | "evidence-first" | "two-step";
  jsonMode: boolean;
  extra?: Record<string, unknown>;
}

const VARIANTS: Variant[] = [
  { name: "A-current", prompt: "current", jsonMode: true },
  { name: "B-current-nothink", prompt: "current", jsonMode: true, extra: NO_THINKING },
  { name: "C-evidence-json", prompt: "evidence-first", jsonMode: true },
  { name: "D-evidence-nojson", prompt: "evidence-first", jsonMode: false },
  {
    name: "E-evidence-nojson-nothink",
    prompt: "evidence-first",
    jsonMode: false,
    extra: NO_THINKING,
  },
  { name: "F-two-step-nothink", prompt: "two-step", jsonMode: false, extra: NO_THINKING },
  { name: "G-kimi", model: "moonshotai/Kimi-K3.1-Pro", prompt: "evidence-first", jsonMode: false },
  {
    name: "H-deepseek",
    model: "deepseek-ai/DeepSeek-V4.1-Flash-1017",
    prompt: "evidence-first",
    jsonMode: false,
  },
];

/** The JSON object inside an answer that may carry reasoning or prose around it. */
function extractJson(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  return start >= 0 && end > start ? text.slice(start, end + 1) : text;
}

async function runVariant(
  client: OpenAI,
  defaultModel: string,
  image: InputImage,
  variant: Variant,
): Promise<Identification[]> {
  const model = variant.model ?? defaultModel;
  const start = Date.now();
  let tokensIn = 0;
  let tokensOut = 0;
  const ask = async (messages: ChatCompletionMessageParam[], jsonMode: boolean) => {
    const completion = await client.chat.completions.create({
      model,
      messages,
      max_tokens: 12_000,
      temperature: 0,
      ...(jsonMode ? { response_format: { type: "json_object" as const } } : {}),
      ...variant.extra,
    });
    tokensIn += completion.usage?.prompt_tokens ?? 0;
    tokensOut += completion.usage?.completion_tokens ?? 0;
    const choice = completion.choices[0];
    return { text: choice?.message.content ?? "", finish: choice?.finish_reason ?? "none" };
  };
  const photo = (text: string): ChatCompletionMessageParam => ({
    role: "user",
    content: [
      { type: "image_url", image_url: { url: toDataUrl(image) } },
      { type: "text", text },
    ],
  });
  try {
    let answer: { text: string; finish: string };
    if (variant.prompt === "current") {
      answer = await ask(
        buildIdentifyMessages({ wholeBike: image, closeUps: [] }),
        variant.jsonMode,
      );
    } else if (variant.prompt === "evidence-first") {
      answer = await ask([photo(EVIDENCE_FIRST_PROMPT)], variant.jsonMode);
    } else {
      const notes = await ask([photo(READ_PROMPT)], false);
      answer = await ask(
        [
          photo(READ_PROMPT),
          { role: "assistant", content: notes.text },
          { role: "user", content: EVIDENCE_FIRST_PROMPT },
        ],
        false,
      );
    }
    const parsed = parseIdentifyAnswer(extractJson(answer.text));
    const stats = `ms=${Date.now() - start} in=${tokensIn} out=${tokensOut} finish=${answer.finish}`;
    if (!parsed.ok) {
      console.warn(`variant ${variant.name}: ${stats} INVALID chars=${answer.text.length}`);
      return [];
    }
    console.info(`variant ${variant.name}: ${stats} ${summarizeIdentifications(parsed.value)}`);
    return parsed.value;
  } catch (error) {
    console.error(`variant ${variant.name}: FAILED ${describeAiError(error)}`);
    return [];
  }
}

/** Run all variants in parallel; return the answer that names the most parts. */
export async function runIdentifyExperiment(
  client: OpenAI,
  model: string,
  image: InputImage,
): Promise<Identification[]> {
  const answers = await Promise.all(VARIANTS.map((v) => runVariant(client, model, image, v)));
  const named = (items: Identification[]) => items.filter((item) => item.brand).length;
  return answers.reduce((best, next) => (named(next) > named(best) ? next : best), []);
}
