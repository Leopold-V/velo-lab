import { z } from "zod";

import {
  identificationSchema,
  type Confidence,
  type Identification,
  type RotorObservation,
} from "./identification";
import type { Slot } from "./schemas/slot";

/**
 * Multi-photo identification merge (SPEC §6.1, §8.1). The rider sends one whole-bike
 * drive-side photo plus optional close-ups; each photo is identified separately and the
 * results are merged here, deterministically:
 * - per slot, the most confident identification wins (ties: the one carrying a model code,
 *   then a model name, then a close-up over the whole-bike shot, whose markings are smaller);
 * - marker positions only ever come from the whole-bike photo, even when a close-up wins
 *   the slot — a close-up has no whole-bike coordinates;
 * - provenance (which photo, which kind) is kept so the review screen can say where a
 *   reading came from.
 */

export const PHOTO_KINDS = ["whole", "wheels", "drivetrain", "cockpit", "other"] as const;
export const photoKindSchema = z.enum(PHOTO_KINDS);
export type PhotoKind = z.infer<typeof photoKindSchema>;

/** Hard cap across the whole onboarding loop, close-up rounds included. */
export const MAX_PHOTOS = 6;

export const mergedIdentificationSchema = identificationSchema.extend({
  /** Which photo this reading came from; absent on results saved before multi-photo. */
  sourceKind: photoKindSchema.optional(),
  sourcePhotoIndex: z.number().int().min(0).optional(),
});
export type MergedIdentification = z.infer<typeof mergedIdentificationSchema>;

export interface IdentificationGroup {
  kind: PhotoKind;
  /** 0-based position of the photo in the upload batch. */
  photoIndex: number;
  identifications: readonly Identification[];
}

const CONFIDENCE_RANK: Record<Confidence, number> = { low: 0, medium: 1, high: 2 };

function infoRank(item: Identification): number {
  return (item.modelCode ? 2 : 0) + (item.model ? 1 : 0) + (item.brand ? 1 : 0);
}

/** True when `candidate` should replace `current` for the same slot. */
function beats(candidate: MergedIdentification, current: MergedIdentification): boolean {
  const byConfidence = CONFIDENCE_RANK[candidate.confidence] - CONFIDENCE_RANK[current.confidence];
  if (byConfidence !== 0) return byConfidence > 0;
  const byInfo = infoRank(candidate) - infoRank(current);
  if (byInfo !== 0) return byInfo > 0;
  // Same confidence and information: a close-up reading is closer to the markings.
  return candidate.sourceKind !== "whole" && current.sourceKind === "whole";
}

function mergeEntries(entries: readonly MergedIdentification[]): MergedIdentification[] {
  const bySlot = new Map<Slot, MergedIdentification>();
  const wholePositions = new Map<Slot, Identification["position"]>();
  for (const entry of entries) {
    if (entry.sourceKind === "whole" && entry.position) {
      wholePositions.set(entry.slot, entry.position);
    }
    const current = bySlot.get(entry.slot);
    if (!current || beats(entry, current)) bySlot.set(entry.slot, entry);
  }
  return [...bySlot.values()].map((winner) => ({
    ...winner,
    // Positions are whole-bike geometry only; never inherit close-up coordinates.
    position: wholePositions.get(winner.slot) ?? null,
  }));
}

/** Merge the per-photo identification groups of one upload batch. */
export function mergeIdentifications(
  groups: readonly IdentificationGroup[],
): MergedIdentification[] {
  return mergeEntries(
    groups.flatMap((group) =>
      group.identifications.map((item) => ({
        ...item,
        sourceKind: group.kind,
        sourcePhotoIndex: group.photoIndex,
      })),
    ),
  );
}

/**
 * Merge a later close-up round into already-merged results (review screen loop).
 * Existing entries keep their provenance and whole-bike positions.
 */
export function mergeCloseUpRound(
  existing: readonly MergedIdentification[],
  incoming: IdentificationGroup,
): MergedIdentification[] {
  return mergeEntries([
    ...existing,
    ...incoming.identifications.map((item) => ({
      ...item,
      sourceKind: incoming.kind,
      sourcePhotoIndex: incoming.photoIndex,
    })),
  ]);
}

/** Slots that matter most for weight/compatibility: ask for a close-up when unsure. */
export const KEY_SLOTS: readonly Slot[] = ["wheelset", "rearDerailleur", "cassette", "crankset"];

export type CloseUpReason = "missing" | "low-confidence" | "ambiguous" | "no-match";

export interface CloseUpRequest {
  slot: Slot;
  reason: CloseUpReason;
  /** Suggested photo label for the upload. */
  kind: PhotoKind;
}

const SLOT_PHOTO_KIND: Partial<Record<Slot, PhotoKind>> = {
  wheelset: "wheels",
  tires: "wheels",
  cassette: "drivetrain",
  chain: "drivetrain",
  crankset: "drivetrain",
  rearDerailleur: "drivetrain",
  frontDerailleur: "drivetrain",
  handlebar: "cockpit",
  stem: "cockpit",
  shifters: "cockpit",
  brakes: "cockpit",
};

export function photoKindForSlot(slot: Slot): PhotoKind {
  return SLOT_PHOTO_KIND[slot] ?? "other";
}

export interface ReviewedPart {
  slot: Slot;
  confidence: Confidence;
  matchStatus: "match" | "ambiguous" | "none";
}

/**
 * Which parts deserve a targeted close-up request: key parts that are missing, read with
 * low confidence, or whose catalog matching is ambiguous/absent. Never blocking — the
 * rider can ignore every request and confirm as-is.
 */
export function closeUpRequests(reviewed: readonly ReviewedPart[]): CloseUpRequest[] {
  const requests: CloseUpRequest[] = [];
  const seen = new Set<Slot>();
  for (const part of reviewed) {
    const reason: CloseUpReason | null =
      part.matchStatus === "ambiguous"
        ? "ambiguous"
        : part.matchStatus === "none"
          ? "no-match"
          : part.confidence === "low"
            ? "low-confidence"
            : null;
    if (reason && !seen.has(part.slot)) {
      seen.add(part.slot);
      requests.push({ slot: part.slot, reason, kind: photoKindForSlot(part.slot) });
    }
  }
  for (const slot of KEY_SLOTS) {
    if (!reviewed.some((part) => part.slot === slot) && !seen.has(slot)) {
      requests.push({ slot, reason: "missing", kind: photoKindForSlot(slot) });
    }
  }
  return requests;
}

/**
 * Merge the rotor observations of every photo: the most confident known mount wins; equally
 * confident photos that disagree give an honest "unknown" rather than a guess.
 */
export function mergeRotorObservations(
  observations: readonly (RotorObservation | undefined)[],
): RotorObservation | undefined {
  const present = observations.filter((o): o is RotorObservation => o !== undefined);
  if (present.length === 0) return undefined;
  const known = present.filter((o) => o.mount !== null);
  if (known.length === 0) return present[0];
  const best = Math.max(...known.map((o) => CONFIDENCE_RANK[o.confidence]));
  const top = known.filter((o) => CONFIDENCE_RANK[o.confidence] === best);
  if (new Set(top.map((o) => o.mount)).size > 1) {
    return { mount: null, confidence: "low", evidence: "Photos disagree on the rotor mount." };
  }
  return top[0];
}
