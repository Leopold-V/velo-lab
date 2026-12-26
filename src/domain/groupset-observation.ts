import { z } from "zod";
import { confidenceSchema } from "./identification";

/**
 * Answer to one closed question about the drivetrain crop: SRAM or Shimano? (SPEC §8.1). Used to
 * choose between versions of a recognised bike, never to name a part by itself.
 */
export const groupsetBrandSchema = z.enum(["SRAM", "Shimano"]);
export type GroupsetBrand = z.infer<typeof groupsetBrandSchema>;

export const groupsetAnswerSchema = z.object({
  frontDerailleurVisible: z.boolean().nullable(),
  /** SRAM AXS front derailleurs carry their own battery; Shimano ones never do. */
  frontDerailleurBattery: z.boolean().nullable(),
  groupset: groupsetBrandSchema.nullable(),
  confidence: confidenceSchema,
});
export type GroupsetAnswer = z.infer<typeof groupsetAnswerSchema>;

/** The brand an answer supports: only when what was seen agrees with the conclusion. */
export function brandFromAnswer(answer: GroupsetAnswer): GroupsetBrand | null {
  if (!answer.frontDerailleurVisible || answer.confidence === "low") return null;
  if (answer.groupset === "SRAM") return answer.frontDerailleurBattery === true ? "SRAM" : null;
  if (answer.groupset === "Shimano") {
    return answer.frontDerailleurBattery === false ? "Shimano" : null;
  }
  return null;
}

/** Two askings (each brand named first once) must agree; anything else is "not settled". */
export function agreedBrand(answers: readonly (GroupsetAnswer | null)[]): GroupsetBrand | null {
  const brands = answers.map((answer) => (answer ? brandFromAnswer(answer) : null));
  const [first] = brands;
  return first && brands.length > 1 && brands.every((brand) => brand === first) ? first : null;
}
