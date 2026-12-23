import "server-only";

import {
  agreedBrand,
  groupsetAnswerSchema,
  type GroupsetAnswer,
  type GroupsetBrand,
} from "@/domain/groupset-observation";
import { describeAiError } from "./describe-error";
import { toDataUrl, type ChatCompletionsClient, type InputImage } from "./identify";
import { buildGroupsetPrompt } from "./prompts/groupset";

const ORDERS = [
  ["SRAM", "Shimano"],
  ["Shimano", "SRAM"],
] as const;

async function ask(
  client: ChatCompletionsClient,
  model: string,
  image: InputImage,
  order: (typeof ORDERS)[number],
): Promise<GroupsetAnswer | null> {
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
            { type: "image_url", image_url: { url: toDataUrl(image) } },
            { type: "text", text: buildGroupsetPrompt(order) },
          ],
        },
      ],
    });
    return groupsetAnswerSchema.parse(JSON.parse(completion.choices[0]?.message.content ?? ""));
  } catch (error) {
    // An extra, never a blocker: the rider simply gets both brands to choose from.
    console.warn(`identify: groupset question failed: ${describeAiError(error)}`);
    return null;
  }
}

/**
 * SRAM or Shimano, from the enlarged drivetrain crop alone. Keep the model's reasoning on and send
 * only this crop: in tests on a real bike, extra photos or no reasoning gave wrong brands.
 */
export async function identifyGroupsetBrand(
  client: ChatCompletionsClient,
  model: string,
  drivetrain: InputImage,
): Promise<GroupsetBrand | null> {
  return agreedBrand(
    await Promise.all(ORDERS.map((order) => ask(client, model, drivetrain, order))),
  );
}
