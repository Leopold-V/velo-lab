import type { GroupsetBrand } from "./groupset-observation";
import type { Confidence, Identification } from "./identification";
import { matchIdentification, normalizeTokens, type MatchResult } from "./matching";
import type { BikeBuild, FactoryPart } from "./schemas/bike-build";
import type { Component } from "./schemas";
import type { Slot } from "./schemas/slot";

/**
 * Recognise the complete bike (SPEC §8.1): the text on the frame gives the model, and the parts the
 * model saw choose between its versions (the same frame is sold with SRAM or Shimano). When the photo
 * cannot settle it, every version still possible is returned and the rider picks.
 */

const GROUPSET_SLOTS: readonly Slot[] = [
  "rearDerailleur",
  "frontDerailleur",
  "shifters",
  "crankset",
  "cassette",
  "chain",
  "brakes",
];
const isGroupsetSlot = (slot: Slot) => GROUPSET_SLOTS.includes(slot);

const CONFIDENCE_WEIGHT: Record<Confidence, number> = { high: 3, medium: 2, low: 0.5 };
/** Below this lead over the next version, the rider chooses. */
const CLEAR_LEAD = 2;
/** Versions this far behind the best one are contradicted by the photo: don't offer them. */
const PLAUSIBLE_GAP = 4;

export interface BikeCandidate {
  build: BikeBuild;
  score: number;
}
export interface BikeMatch {
  status: "match" | "ambiguous" | "none";
  candidates: BikeCandidate[];
}

/** Brand and name of a factory part, whether it points to the catalog or only has a name. */
export function factoryPartName(
  part: FactoryPart,
  catalog: readonly Component[],
): { brand: string; model: string } | null {
  if (!("componentId" in part)) return part;
  const component = catalog.find((item) => item.id === part.componentId);
  return component ? { brand: component.brand, model: component.model } : null;
}

const sameBrand = (a: string, b: string) =>
  normalizeTokens(a).join("") === normalizeTokens(b).join("");

/** True when everything read in the model name is also in the factory part's name. */
function modelFits(read: string | null, factoryModel: string): boolean {
  if (!read) return true;
  const factory = new Set(normalizeTokens(factoryModel));
  return normalizeTokens(read).every((token) => factory.has(token));
}

/** How much one reading speaks for (+) or against (−) a version. */
function readingScore(
  reading: Identification,
  build: BikeBuild,
  catalog: readonly Component[],
): number {
  const part = build.parts[reading.slot];
  const factory = part && factoryPartName(part, catalog);
  if (!factory || !reading.brand) return 0;
  const weight = CONFIDENCE_WEIGHT[reading.confidence];
  if (!sameBrand(reading.brand, factory.brand)) {
    // Riders replace wheels, tires and saddles far more often than a groupset.
    return isGroupsetSlot(reading.slot) ? -weight : 0;
  }
  return modelFits(reading.model, factory.model) ? weight : weight / 2;
}

export function matchBike(
  photo: {
    markings: readonly string[];
    identifications: readonly Identification[];
    /** Answer to the closed "SRAM or Shimano?" question, when settled. */
    groupsetBrand?: GroupsetBrand | null;
  },
  builds: readonly BikeBuild[],
  catalog: readonly Component[],
): BikeMatch {
  const read = new Set(
    [
      ...photo.markings,
      // The frame has no slot, so its name sometimes lands on the seatpost or handlebar.
      ...photo.identifications.map((item) => `${item.brand ?? ""} ${item.model ?? ""}`),
    ].flatMap(normalizeTokens),
  );
  const reads = (text: string) => normalizeTokens(text).every((token) => read.has(token));
  const sameMaker = builds.filter((build) => reads(build.brand));
  const sameFrame = sameMaker.filter((build) => reads(build.family.split(" ")[0] ?? build.family));
  // Only the maker was read ("CANYON"): still offer its bikes, but as a question.
  const frameRead = sameFrame.length > 0;
  const possible = frameRead ? sameFrame : sameMaker;
  const { groupsetBrand } = photo;
  const sameGroupset = groupsetBrand
    ? possible.filter((build) => build.groupset.startsWith(groupsetBrand))
    : [];
  const candidates = (sameGroupset.length > 0 ? sameGroupset : possible)
    .map((build) => ({
      build,
      score: photo.identifications.reduce(
        (sum, reading) => sum + readingScore(reading, build, catalog),
        0,
      ),
    }))
    .sort(
      (a, b) =>
        b.score - a.score || b.build.year - a.build.year || a.build.id.localeCompare(b.build.id),
    );
  const [best, second] = candidates;
  if (!best) return { status: "none", candidates: [] };
  const plausible = candidates.filter(({ score }) => best.score - score < PLAUSIBLE_GAP);
  // A lone version is not proof: without any supporting part, still ask.
  const clear =
    frameRead && best.score >= CLEAR_LEAD && (!second || best.score - second.score >= CLEAR_LEAD);
  return { status: clear ? "match" : "ambiguous", candidates: clear ? [best] : plausible };
}

/**
 * Once the rider confirmed the bike: does the factory part stand for this slot, or does the photo
 * show the part was changed? The groupset follows the confirmed version unless the photo surely
 * shows another catalog part; elsewhere a different brand read with some confidence means a swap.
 */
export function factoryPartApplies(
  reading: Identification | undefined,
  factoryPart: FactoryPart,
  catalog: readonly Component[],
  result: MatchResult | undefined = reading && matchIdentification(reading, catalog),
): boolean {
  if (!reading?.brand) return true;
  const factory = factoryPartName(factoryPart, catalog);
  if (!factory) return false;
  if (sameBrand(reading.brand, factory.brand) && modelFits(reading.model, factory.model)) {
    return true;
  }
  if (isGroupsetSlot(reading.slot)) {
    return !(result?.status === "match" && reading.confidence === "high");
  }
  return reading.confidence === "low";
}
