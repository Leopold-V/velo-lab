import type { CassetteMount, CassetteSpecs } from "@/domain/schemas";
import type { RuleResult } from "./types";

interface CassetteInput {
  mount: CassetteSpecs["mount"];
  alsoFits?: readonly CassetteMount[];
}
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
 * SPEC §9 "Freehub body": the wheel's freehub must accept the cassette's mount or one of the
 * bodies it also fits (`alsoFits`). If the wheel has an
 * alternative freehub body for that mount, the swap works with an extra part (warning).
 */
export function checkFreehubBody(
  cassette: CassetteInput | undefined,
  wheel: WheelInput | undefined,
): RuleResult<FreehubBodyCode, FreehubBodyExtraPart> {
  if (cassette === undefined || wheel === undefined) {
    return { status: "unknown", code: "freehub-unknown" };
  }
  const fits = [cassette.mount, ...(cassette.alsoFits ?? [])];
  if (fits.some((mount) => wheel.freehubBodies.includes(mount))) {
    return { status: "ok", code: "freehub-supported" };
  }
  const alternative = fits.find((mount) => wheel.alternativeFreehubBodies?.includes(mount));
  if (alternative !== undefined) {
    return {
      status: "warning",
      code: "freehub-swap-needed",
      extraParts: [`freehub-body:${alternative}`],
    };
  }
  return { status: "incompatible", code: "freehub-unsupported" };
}
