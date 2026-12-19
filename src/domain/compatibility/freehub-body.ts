import type { CassetteMount, CassetteSpecs } from "@/domain/schemas";
import type { CompatibilityResult } from "./types";

type CassetteInput = Pick<CassetteSpecs, "mount">;
interface WheelInput {
  freehubBodies: readonly CassetteMount[];
  alternativeFreehubBodies?: readonly CassetteMount[];
}

/**
 * SPEC §9 "Freehub body": the wheel's freehub must accept the cassette mount. If the wheel has an
 * alternative freehub body for that mount, the swap works with an extra part (warning).
 */
export function checkFreehubBody(
  cassette: CassetteInput | undefined,
  wheel: WheelInput | undefined,
): CompatibilityResult {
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
