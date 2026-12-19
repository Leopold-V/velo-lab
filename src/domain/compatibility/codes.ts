import { cassetteMountSchema } from "@/domain/schemas";
import { AXLE_STANDARD_CODES } from "./axle-standard";
import { BRAKE_TYPE_CODES } from "./brake-type";
import { CASSETTE_CAPACITY_CODES } from "./cassette-capacity";
import { SWAP_CODES } from "./check-swap";
import { DRIVETRAIN_SPEEDS_CODES } from "./drivetrain-speeds";
import { FREEHUB_BODY_CODES, type FreehubBodyExtraPart } from "./freehub-body";
import { ROTOR_MOUNT_CODES, ROTOR_MOUNT_EXTRA_PARTS } from "./rotor-mount";
import { SHIFTING_SYSTEM_CODES } from "./shifting-system";
import { TIRE_CLEARANCE_CODES } from "./tire-clearance";
import { TIRE_RIM_CODES } from "./tire-rim";

/**
 * Every reason code the compatibility layer can produce: each rule's codes plus `checkSwap`'s own.
 * Rules are typed against their list, so a new code must be added there and shows up here.
 */
export const COMPATIBILITY_CODES = [
  ...DRIVETRAIN_SPEEDS_CODES,
  ...FREEHUB_BODY_CODES,
  ...SHIFTING_SYSTEM_CODES,
  ...BRAKE_TYPE_CODES,
  ...ROTOR_MOUNT_CODES,
  ...AXLE_STANDARD_CODES,
  ...TIRE_CLEARANCE_CODES,
  ...TIRE_RIM_CODES,
  ...CASSETTE_CAPACITY_CODES,
  ...SWAP_CODES,
] as const;
export type CompatibilityCode = (typeof COMPATIBILITY_CODES)[number];

/** Every machine-readable extra part id a rule can ask for. */
export const EXTRA_PART_IDS = [
  ...cassetteMountSchema.options.map((mount): FreehubBodyExtraPart => `freehub-body:${mount}`),
  ...ROTOR_MOUNT_EXTRA_PARTS,
] as const;
export type ExtraPartId = (typeof EXTRA_PART_IDS)[number];

const CODE_SET: ReadonlySet<string> = new Set(COMPATIBILITY_CODES);
const EXTRA_PART_SET: ReadonlySet<string> = new Set(EXTRA_PART_IDS);

/** Narrow a code read from a `SwapCheck` (typed as string at the zod boundary). */
export function isCompatibilityCode(code: string): code is CompatibilityCode {
  return CODE_SET.has(code);
}

export function isExtraPartId(id: string): id is ExtraPartId {
  return EXTRA_PART_SET.has(id);
}
