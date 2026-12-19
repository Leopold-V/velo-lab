import type { CassetteMount, CassetteSpecs } from "@/domain/schemas";
import type { RuleResult } from "./types";

type CassetteInput = Pick<CassetteSpecs, "mount">;
interface WheelInput {
  freehubBodies: readonly CassetteMount[];
  alternativeFreehubBodies?: readonly CassetteMount[];
}

/** Every reason code this rule can return (explanations must cover each one). */
export const FREEHUB_BODY_CODES = [
  "freehub-supported",
  "freehub-swap-needed",
  "freehub-unsupported",
  "freehub-unknown",
] as const;
export type FreehubBodyCode = (typeof FREEHUB_BODY_CODES)[number];

/** Extra part this rule can ask for: a freehub body for the cassette's mount. */
export type FreehubBodyExtraPart = `freehub-body:${CassetteMount}`;

/**
 * SPEC §9 "Freehub body": the wheel's freehub must accept the cassette mount. If the wheel has an
 * alternative freehub body for that mount, the swap works with an extra part (warning).
 */
export function checkFreehubBody(
  cassette: CassetteInput | undefined,
  wheel: WheelInput | undefined,
): RuleResult<FreehubBodyCode, FreehubBodyExtraPart> {
  if (cassette === undefined || wheel === undefined) {
    return { status: "unknown", code: "freehub-unknown" };
  }
  if (wheel.freehubBodies.includes(cassette.mount)) {
    return { status: "ok", code: "freehub-supported" };
  }
  if (wheel.alternativeFreehubBodies?.includes(cassette.mount)) {
    return {
      status: "warning",
      code: "freehub-swap-needed",
      extraParts: [`freehub-body:${cassette.mount}`],
    };
  }
  return { status: "incompatible", code: "freehub-unsupported" };
}
