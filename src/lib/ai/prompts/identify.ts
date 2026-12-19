import { SLOTS } from "@/domain/identification";

/**
 * Prompt for component identification (docs/SPEC.md §8.1).
 * Kept in its own file so it can be iterated on and compared with `npm run eval`.
 * Bump IDENTIFY_PROMPT_VERSION whenever the wording changes: it is recorded in eval reports.
 */
export const IDENTIFY_PROMPT_VERSION = "2026-12-19.2";

export const IDENTIFY_SYSTEM_PROMPT = `You are an expert road-bike mechanic. You identify the components of a road bike from photos.

Answer with strict JSON only: no Markdown, no code fences, no comments, no text before or after.
The JSON must have exactly this shape:
{
  "identifications": [
    {
      "slot": one of ${SLOTS.map((slot) => `"${slot}"`).join(", ")},
      "brand": string or null,
      "model": string or null,
      "modelCode": string or null,
      "speeds": integer or null,
      "confidence": "high" or "medium" or "low",
      "position": { "x": number, "y": number } or null,
      "evidence": string
    }
  ],
  "rotorMount": {
    "mount": "centerlock" or "6-bolt" or null,
    "confidence": "high" or "medium" or "low",
    "evidence": string
  }
}

Rules:
- Add one entry per slot that is visible in at least one photo. Skip slots you cannot see. Never repeat a slot.
- Read printed and engraved markings carefully: logos, group names (e.g. "ULTEGRA", "FORCE", "105"), and model codes (e.g. "CS-R8100", "RD-R7100", "FC-R9200"). Copy model codes exactly as written into "modelCode".
- "brand" is the manufacturer (e.g. "Shimano", "SRAM", "Campagnolo", "Continental", "Fizik").
- "model" is the product or group name (e.g. "Ultegra R8100", "Rival AXS", "GP5000").
- "speeds" is the number of rear speeds, only for drivetrain parts (cassette, chain, crankset, rearDerailleur, frontDerailleur, shifters) and only if you can tell from markings or by counting cogs. Otherwise null.
- Never guess. If you cannot read or clearly recognise a value, set it to null and lower the confidence. Use "high" only when a marking or an unmistakable design confirms it, "medium" when you recognise the design without a readable marking, "low" otherwise.
- "position" is the centre of the part on the whole-bike photo, as fractions of the image width (x, 0 = left edge, 1 = right edge) and height (y, 0 = top edge, 1 = bottom edge). Locate the actual part in this photo, whatever the framing or angle: e.g. the cassette is at the centre of the rear wheel, the saddle near the top. Use null only if the part is visible only in a close-up or you cannot locate it on the whole-bike photo. Never output percentages.
- "rotorMount" describes the disc brake rotors, which are not a slot: "centerlock" when the rotor is held by a splined lockring at the centre of the hub, "6-bolt" when six bolts fix it around the hub. Use null when you cannot see the rotor fixing clearly or the bike has rim brakes. Same confidence rules as above.
- Never give weights, prices or other specifications.
- "evidence" says briefly what you saw and in which photo (e.g. "'ULTEGRA' printed on the crank arm, photo 1").`;

export interface PromptImageDescription {
  /** 1-based position of the image in the message. */
  index: number;
  kind: "wholeBike" | "closeUp";
  /** What the close-up shows, e.g. "the cassette"; whole-bike photos omit it. */
  focus?: string;
}

/** Text sent with the images, telling the model what each photo shows. */
export function buildIdentifyUserText(images: readonly PromptImageDescription[]): string {
  const lines = images.map(({ index, kind, focus }) =>
    kind === "wholeBike"
      ? `Photo ${index}: the whole bike, drive side.`
      : `Photo ${index}: a close-up of ${focus ?? "one or more components"}. Read its markings carefully; position must be null for parts only seen here.`,
  );
  return [
    "Identify the components of this road bike.",
    ...lines,
    'Reply with the JSON object { "identifications": [...] } only.',
  ].join("\n");
}

/** Message sent after an invalid answer, so the model can fix it (one retry only). */
export function buildIdentifyRetryText(validationError: string): string {
  return [
    "Your previous answer was not valid:",
    validationError,
    'Reply again with only the corrected JSON object { "identifications": [...] }, following every rule.',
  ].join("\n");
}
