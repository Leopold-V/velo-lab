import type { GroupsetBrand } from "@/domain/groupset-observation";

/** One closed question on the enlarged drivetrain crop (docs/SPEC.md §8.1). */
export function buildGroupsetPrompt([first, second]: readonly [GroupsetBrand, GroupsetBrand]) {
  return `This is a photo of one road bike.
Which brand is its groupset: ${first} or ${second}?

Look at the front derailleur (above the chainrings), the crank and the brake levers:
- SRAM AXS: the front derailleur carries its own small box-shaped battery and has no cable or wire.
- Shimano: the front derailleur carries no battery; the crank has four unevenly spaced arms.

Reply with JSON only:
{"frontDerailleurVisible": true or false, "frontDerailleurBattery": true or false or null, "crankArms": integer or null, "groupset": "${first}" or "${second}" or null, "confidence": "high" or "medium" or "low"}
Use null when you cannot see it. Do not guess from what is common.`;
}
