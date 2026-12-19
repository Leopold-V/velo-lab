import type { CassetteMount, CassetteSpecs } from "@/domain/schemas";
import type { CompatibilityResult } from "./types";

interface CassetteInput {
  mount: CassetteSpecs["mount"];
  alsoFits?: readonly CassetteMount[];
}
interface WheelInput {
  freehubBodies: readonly CassetteMount[];
  alternativeFreehubBodies?: readonly CassetteMount[];
}

/**
 * SPEC §9 "Freehub body": the wheel's freehub must accept the cassette's mount or one of the
 * bodies it also fits (`alsoFits`). If the wheel has an
 * alternative freehub body for that mount, the swap works with an extra part (warning).
 */
export function checkFreehubBody(
  cassette: CassetteInput | undefined,
  wheel: WheelInput | undefined,
): CompatibilityResult {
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
