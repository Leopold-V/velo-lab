import type { Identification } from "@/domain/identification";

/**
 * One log line per identification run: slot, brand/model the model read, confidence. Deliberately
 * leaves out "evidence" (free text that could describe the photo's surroundings), positions and
 * the photo itself (SPEC §8.3), so logs help tune the prompt without holding personal data.
 */
export function summarizeIdentifications(identifications: readonly Identification[]): string {
  if (identifications.length === 0) return "none";
  return identifications
    .map((item) => {
      const name = [item.brand, item.model, item.modelCode].filter(Boolean).join(" ") || "?";
      return `${item.slot}=${name.slice(0, 60)}(${item.confidence})`;
    })
    .join("; ");
}
