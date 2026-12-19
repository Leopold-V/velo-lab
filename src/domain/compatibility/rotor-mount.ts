import type { BrakeType, RotorMount } from "@/domain/schemas";
import type { RuleResult } from "./types";

interface DiscInput {
  brakeType: BrakeType;
  rotorMount?: RotorMount;
}

/** Every reason code this rule can return (explanations must cover each one). */
export const ROTOR_MOUNT_CODES = [
  "rotor-mount-match",
  "rotor-mount-not-applicable",
  "rotor-mount-adapter-needed",
  "rotor-mount-rotors-needed",
  "rotor-mount-unknown",
] as const;
export type RotorMountCode = (typeof ROTOR_MOUNT_CODES)[number];

/** Extra parts this rule can ask for. */
export const ROTOR_MOUNT_EXTRA_PARTS = [
  "rotor-adapter:centerlock-to-6-bolt",
  "rotors:6-bolt",
] as const;
export type RotorMountExtraPart = (typeof ROTOR_MOUNT_EXTRA_PARTS)[number];

/**
 * SPEC §9 "Rotor mount": the wheel hub's rotor interface vs the rotors of the brake set.
 * Only applies when both are disc (a rim/disc mismatch is reported by the brake-type rule).
 * - 6-bolt rotors on a centerlock hub → warning, needs an adapter.
 * - centerlock rotors on a 6-bolt hub → warning, needs 6-bolt rotors.
 */
export function checkRotorMount(
  wheel: DiscInput | undefined,
  brakes: DiscInput | undefined,
): RuleResult<RotorMountCode, RotorMountExtraPart> {
  if (wheel === undefined || brakes === undefined) {
    return { status: "unknown", code: "rotor-mount-unknown" };
  }
  if (wheel.brakeType !== "disc" || brakes.brakeType !== "disc") {
    return { status: "ok", code: "rotor-mount-not-applicable" };
  }
  if (wheel.rotorMount === undefined || brakes.rotorMount === undefined) {
    return { status: "unknown", code: "rotor-mount-unknown" };
  }
  if (wheel.rotorMount === brakes.rotorMount) {
    return { status: "ok", code: "rotor-mount-match" };
  }
  return wheel.rotorMount === "centerlock"
    ? {
        status: "warning",
        code: "rotor-mount-adapter-needed",
        extraParts: ["rotor-adapter:centerlock-to-6-bolt"],
      }
    : { status: "warning", code: "rotor-mount-rotors-needed", extraParts: ["rotors:6-bolt"] };
}
