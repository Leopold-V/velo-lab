import type { Identification } from "@/domain/identification";
import type { Component } from "@/domain/schemas";

/**
 * Catalog matching (docs/SPEC.md §8.1): deterministic fuzzy match of one VLM identification
 * against catalog components. The VLM never picks catalog ids; this code does, and the rider
 * confirms on the review screen.
 *
 * Scoring (0..1, explainable via `reasons`): weighted mean of the signals present —
 * brand 0.2, model tokens 0.5, model code 0.3. An exact model-code match floors the score
 * at 0.92 (unless the brand clearly mismatches). Brand alone is capped at 0.35: a brand
 * never identifies a part. A speeds mismatch (when both sides state speeds) excludes the
 * candidate outright.
 *
 * Status thresholds:
 * - "match": top score ≥ 0.8 and at least 0.08 ahead of the runner-up.
 * - "ambiguous": a candidate scores ≥ 0.45 but the above does not hold (close runner-up,
 *   or a merely plausible top score) — the review screen asks the rider.
 * - "none": nothing reaches 0.45.
 */

export type MatchStatus = "match" | "ambiguous" | "none";

export interface MatchCandidate {
  component: Component;
  /** 0..1, see module doc for how it is computed. */
  score: number;
  reasons: string[];
}

export interface MatchResult {
  status: MatchStatus;
  /** Candidates at or above the threshold, best first. */
  candidates: MatchCandidate[];
}

export interface MatchOptions {
  /** Minimum score for a candidate to be listed. Default 0.45. */
  minScore?: number;
  /** Maximum candidates returned. Default 5. */
  limit?: number;
}

export const MATCH_SURE_SCORE = 0.8;
export const MATCH_CANDIDATE_SCORE = 0.45;
export const MATCH_MARGIN = 0.08;

/** Generic words that say what a part is, not which one it is. */
const STOPWORDS = new Set([
  "rear",
  "front",
  "derailleur",
  "cassette",
  "chain",
  "crankset",
  "wheelset",
  "wheels",
  "wheel",
  "tires",
  "tire",
  "tyre",
  "tyres",
  "disc",
  "rim",
  "brake",
  "brakes",
  "shifter",
  "shifters",
  "handlebar",
  "stem",
  "seatpost",
  "saddle",
  "pedals",
  "pedal",
  "speed",
  "spd",
  "the",
  "and",
  "with",
  "for",
]);

/**
 * Known aliases, token → equivalent tokens. Shimano 12-speed cassettes are sold under
 * CS-R7101/CS-R8101 but photos and markings may show R7100/R8100 (docs/HANDOFF.md §5);
 * "GP5000" is how Continental's Grand Prix 5000 is written on the tire. Elitewheels rims only
 * say "ELITE".
 */
const ALIASES: Record<string, string[]> = {
  r7100: ["r7101"],
  r7101: ["r7100"],
  r8100: ["r8101"],
  r8101: ["r8100"],
  gp5000: ["grand", "prix", "5000"],
  gp: ["grand", "prix"],
  elitewheels: ["elite"],
};

/** Lowercase, strip accents, split on anything non-alphanumeric. */
export function normalizeTokens(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 0)
    .flatMap((token) => {
      // "700x28c" (tire size) and "30t" (cog teeth) should match a plain "28" / "30" reading.
      const size = token.match(/^(\d+)x(\d+)c?$/);
      if (size) return [size[1] as string, size[2] as string];
      const teeth = token.match(/^(\d+)[a-z]$/);
      if (teeth) return [teeth[1] as string];
      return [token];
    });
}

/** Compact form ignoring case, accents, spaces and punctuation: "XG-1270" → "xg1270". */
export function compactForm(text: string): string {
  return normalizeTokens(text).join("");
}

function expandAliases(tokens: string[]): Set<string> {
  const expanded = new Set(tokens);
  for (const token of tokens) {
    for (const alias of ALIASES[token] ?? []) expanded.add(alias);
  }
  return expanded;
}

function meaningfulTokens(text: string | null): string[] {
  if (text === null) return [];
  return normalizeTokens(text).filter((token) => !STOPWORDS.has(token));
}

/** Tokens that look like model codes: contain a digit, e.g. "r7150", "xg1270", "303". */
function codeTokens(tokens: string[]): string[] {
  return tokens.filter((token) => /\d/.test(token));
}

function componentSpeeds(component: Component): number | null {
  const specs = component.specs as { speeds?: number };
  return typeof specs.speeds === "number" ? specs.speeds : null;
}

function scoreCandidate(
  identification: Identification,
  component: Component,
): MatchCandidate | null {
  const reasons: string[] = [];

  const speeds = componentSpeeds(component);
  if (identification.speeds !== null && speeds !== null && identification.speeds !== speeds) {
    return null; // A 12-speed identification never matches an 11-speed part.
  }

  // Brand signal.
  let brandScore: number | null = null;
  const brandTokens = meaningfulTokens(identification.brand);
  if (brandTokens.length > 0) {
    const componentBrand = expandAliases(normalizeTokens(component.brand));
    const hits = brandTokens.filter((token) => componentBrand.has(token)).length;
    brandScore = hits / brandTokens.length;
    if (brandScore === 1) reasons.push(`brand "${component.brand}" matches`);
    else if (brandScore === 0) reasons.push(`brand differs from "${component.brand}"`);
  }

  // Model token signal: how much of what the VLM read is in the catalog model name,
  // with a penalty for distinguishing numbers the catalog has but the reading lacks
  // only when the reading itself carries numbers (a range like 10-30 vs 10-36).
  let modelScore: number | null = null;
  const queryTokens = meaningfulTokens(identification.model).filter(
    (token) => !brandTokens.includes(token),
  );
  const catalogTokens = expandAliases([
    ...meaningfulTokens(component.model),
    ...meaningfulTokens(component.modelCode ?? null),
  ]);
  if (queryTokens.length > 0) {
    const queryExpanded = expandAliases(queryTokens);
    const hits = [...queryExpanded].filter((token) => catalogTokens.has(token)).length;
    const coverage = hits / Math.max(queryTokens.length, 1);
    modelScore = Math.min(1, coverage);
    const queryCodes = codeTokens(queryTokens);
    const queryWords = queryTokens.filter((token) => !/\d/.test(token));
    if (queryWords.length > 0) {
      // Distinctive words distinguish ranges (Force vs RED, "S TR" vs clincher):
      // missing one must hurt more than missing a generic token.
      const wordHits = queryWords.filter(
        (token) =>
          expandAliases([token]).size &&
          [...expandAliases([token])].some((t) => catalogTokens.has(t)),
      ).length;
      modelScore = 0.5 * modelScore + 0.5 * (wordHits / queryWords.length);
    }
    if (queryCodes.length > 0) {
      const catalogCodes = codeTokens([...catalogTokens]);
      const codeHits = queryCodes.filter((token) => catalogTokens.has(token)).length;
      const codeCoverage = codeHits / queryCodes.length;
      // Numbers distinguish variants (10-30 vs 10-36, 25 vs 28 mm): weight them heavily.
      modelScore = 0.5 * modelScore + 0.5 * codeCoverage;
      if (codeCoverage === 1 && catalogCodes.length > queryCodes.length) {
        // Reading matches a subset of the variant numbers: plausible, not certain.
        modelScore = Math.min(modelScore, 0.9);
      }
    }
    if (modelScore >= 0.99) reasons.push("model name matches");
    else if (modelScore >= 0.5) reasons.push("model name partially matches");
  }

  // Model code signal: the engraved code read from the part vs the catalog code.
  let codeScore: number | null = null;
  let exactCode = false;
  if (identification.modelCode !== null) {
    const read = compactForm(identification.modelCode);
    const catalogCode = component.modelCode ? compactForm(component.modelCode) : "";
    const catalogModel = compactForm(component.model);
    if (read.length >= 3 && (read === catalogCode || catalogModel.includes(read))) {
      codeScore = 1;
      exactCode = true;
      reasons.push(`model code "${identification.modelCode}" matches`);
    } else if (
      catalogCode.length > 0 &&
      (catalogCode.includes(read) || read.includes(catalogCode))
    ) {
      codeScore = 0.7;
      reasons.push(`model code "${identification.modelCode}" partially matches`);
    } else {
      codeScore = 0;
    }
  }

  const signals: Array<[number, number]> = [];
  if (brandScore !== null) signals.push([brandScore, 0.2]);
  if (modelScore !== null) signals.push([modelScore, 0.5]);
  if (codeScore !== null) signals.push([codeScore, 0.3]);
  if (signals.length === 0) return null;

  const totalWeight = signals.reduce((sum, [, weight]) => sum + weight, 0);
  let score = signals.reduce((sum, [value, weight]) => sum + value * weight, 0) / totalWeight;

  if (modelScore === null && codeScore === null) {
    score = Math.min(score, 0.35); // Brand alone never identifies a part.
    reasons.push("brand only, no model read");
  }
  if (exactCode && brandScore !== 0) score = Math.max(score, 0.92);
  if (brandScore === 0) score = Math.min(score, 0.4); // Wrong brand caps everything.

  return { component, score: Math.round(score * 1000) / 1000, reasons };
}

/**
 * Match one identification against the catalog. Only components of the identified slot
 * are considered. Pure and deterministic: same input, same output, ties broken by id.
 */
export function matchIdentification(
  identification: Identification,
  catalog: readonly Component[],
  options: MatchOptions = {},
): MatchResult {
  const minScore = options.minScore ?? MATCH_CANDIDATE_SCORE;
  const limit = options.limit ?? 5;

  const scored = catalog
    .filter((component) => component.slot === identification.slot)
    .map((component) => scoreCandidate(identification, component))
    .filter((candidate): candidate is MatchCandidate => candidate !== null)
    .sort((a, b) => b.score - a.score || a.component.id.localeCompare(b.component.id));

  const candidates = scored.filter((candidate) => candidate.score >= minScore).slice(0, limit);
  const top = candidates[0];
  if (!top || top.score < MATCH_CANDIDATE_SCORE) return { status: "none", candidates };
  const runnerUp = candidates[1];
  const clear =
    top.score >= MATCH_SURE_SCORE &&
    (runnerUp === undefined || top.score - runnerUp.score >= MATCH_MARGIN);
  return { status: clear ? "match" : "ambiguous", candidates };
}
