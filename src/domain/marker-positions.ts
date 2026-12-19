import type { PartPosition } from "./identification";
import type { Slot } from "./schemas/slot";

/**
 * Marker geometry for the bike stage. Positions are fractions of the photo (0..1) so they
 * survive any display size; the stage container keeps the photo's real aspect ratio, so a
 * fraction always points at the same spot on the bike. Priority: rider drag correction,
 * then the vision model's located position, then the mockup fallback below.
 */

/** Mockup positions (visual direction A) for a standard drive-side framing. */
export const FALLBACK_MARKER_POSITIONS: Record<Slot, PartPosition> = {
  wheelset: { x: 0.11, y: 0.42 },
  tires: { x: 0.74, y: 0.52 },
  cassette: { x: 0.255, y: 0.82 },
  chain: { x: 0.36, y: 0.72 },
  crankset: { x: 0.46, y: 0.86 },
  rearDerailleur: { x: 0.3, y: 0.78 },
  frontDerailleur: { x: 0.43, y: 0.58 },
  shifters: { x: 0.79, y: 0.34 },
  brakes: { x: 0.72, y: 0.48 },
  handlebar: { x: 0.8, y: 0.2 },
  stem: { x: 0.72, y: 0.28 },
  seatpost: { x: 0.4, y: 0.3 },
  saddle: { x: 0.4, y: 0.14 },
  pedals: { x: 0.51, y: 0.88 },
};

/** Keep a dragged marker inside the photo, with a small margin so it stays tappable. */
export function clampMarkerPosition(position: PartPosition): PartPosition {
  const clamp = (value: number) => Math.min(0.98, Math.max(0.02, value));
  return { x: clamp(position.x), y: clamp(position.y) };
}

export function resolveMarkerPosition(
  slot: Slot,
  identified: PartPosition | null | undefined,
  corrected: PartPosition | undefined,
): PartPosition {
  return corrected ?? identified ?? FALLBACK_MARKER_POSITIONS[slot];
}
