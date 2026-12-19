import { resolvePart } from "@/domain/bike-parts";
import {
  isCompatibilityCode,
  isExtraPartId,
  type CompatibilityCode,
  type CompatibilityStatus,
  type ExtraPartId,
  type RuleId,
  type SwapCheck,
  type SwapRuleResult,
} from "@/domain/compatibility";
import type {
  AxleStandard,
  Bike,
  BrakeType,
  CassetteMount,
  Catalog,
  Component,
  ComponentOf,
  RotorMount,
  ShiftingSystem,
  Slot,
} from "@/domain/schemas";
import { isComponentOf } from "@/domain/schemas";

/**
 * Deterministic swap explanations (SPEC §6.3 step 3, §8.2): turn a `checkSwap` result into short
 * mechanic-style sentences, as i18n keys + typed params, so this module stays language-free.
 *
 * Every param value is read from the catalog / frame data that the rules compared — never computed
 * or guessed. The structured `SwapExplanation` (keys, params, source codes) is also the intended
 * input for the future `/api/explain` text model, which may only rephrase it and must not add
 * numbers that are not in the params.
 */

export type ExplanationTone = CompatibilityStatus;

/** What a rule checks, used to name what we could not verify ("unknown" sentences). */
export const CHECK_TOPICS = [
  "speeds",
  "freehub",
  "cassette-capacity",
  "shifting",
  "brake-type",
  "rotor-mount",
  "front-axle",
  "rear-axle",
  "axles",
  "tire-clearance",
  "tire-rim",
  "tubeless",
  "hookless",
  "tire-range",
] as const;
export type CheckTopic = (typeof CHECK_TOPICS)[number];

/** A counterpart named in a sentence: one of the rider's parts, or the frame. */
export type PartRef = Slot | "frame";

/** Typed params: the UI formats each one for the locale (units, standard names, lists). */
export type ExplanationParam =
  | { type: "count"; value: number }
  | { type: "mm"; value: number }
  | { type: "mmRange"; min: number; max: number }
  | { type: "axle"; value: AxleStandard }
  | { type: "mount"; value: CassetteMount }
  | { type: "shifting"; value: ShiftingSystem }
  | { type: "brakeType"; value: BrakeType }
  | { type: "rotorMount"; value: RotorMount }
  | { type: "part"; value: PartRef }
  | { type: "checks"; value: CheckTopic[] };

export const EXPLANATION_KEYS = [
  // ok
  "explain.speeds.match",
  "explain.freehub.supported.wheels",
  "explain.freehub.supported.cassette",
  "explain.capacity.ok",
  "explain.shifting.match",
  "explain.brakeType.match",
  "explain.rotorMount.match",
  "explain.axle.front.match",
  "explain.axle.rear.match",
  "explain.axles.match",
  "explain.carryOver.wheels",
  "explain.carryOver.wheelsRotors",
  "explain.clearance.ok",
  "explain.tireRim.ok",
  // warning
  "explain.freehub.swapNeeded.wheels",
  "explain.freehub.swapNeeded.cassette",
  "explain.rotorMount.adapterNeeded",
  "explain.rotorMount.rotorsNeeded",
  "explain.tireRim.narrower",
  "explain.tireRim.wider",
  "explain.fallback.warning",
  // incompatible
  "explain.speeds.mismatch",
  "explain.freehub.unsupported.wheels",
  "explain.freehub.unsupported.cassette",
  "explain.capacity.exceeded",
  "explain.shifting.mismatch",
  "explain.brakeType.mismatch.wheelsFrame",
  "explain.brakeType.mismatch.wheelsBrakes",
  "explain.brakeType.mismatch.brakesFrame",
  "explain.brakeType.mismatch.brakesWheels",
  "explain.axle.front.mismatch",
  "explain.axle.rear.mismatch",
  "explain.clearance.tooWide",
  "explain.tireRim.needsTubeless.wheels",
  "explain.tireRim.needsTubeless.tires",
  "explain.tireRim.tooNarrowHookless",
  "explain.slotMismatch",
  "explain.fallback.incompatible",
  // unknown
  "explain.unknown.frame",
  "explain.unknown.unidentified",
  "explain.unknown.data",
  "explain.noRules",
] as const;
export type ExplanationKey = (typeof EXPLANATION_KEYS)[number];

export const EXTRA_PART_KEYS = [
  "explain.extra.freehub",
  "explain.extra.rotorAdapter",
  "explain.extra.rotors6Bolt",
] as const;
export type ExtraPartKey = (typeof EXTRA_PART_KEYS)[number];

export interface ExplanationItem {
  tone: ExplanationTone;
  key: ExplanationKey;
  params: Record<string, ExplanationParam>;
  /** The rule codes this sentence explains (traceability, and input for a future model). */
  codes: CompatibilityCode[];
}

export interface ExtraPartItem {
  id: ExtraPartId;
  key: ExtraPartKey;
  params: Record<string, ExplanationParam>;
}

export interface SwapExplanation {
  status: CompatibilityStatus;
  /** Worst first: incompatible, warning, unknown, then what carries over. */
  items: ExplanationItem[];
  extraParts: ExtraPartItem[];
}

/** Sentences shown before "Details"; the rest stays one tap away. */
export const EXPLANATION_SUMMARY_LIMIT = 3;

/**
 * Every compatibility code with the tone of its sentence. `topic` = what an unknown could not
 * check; `silent` = deliberately no sentence (another rule already says it).
 */
export const CODE_EXPLANATIONS: Record<
  CompatibilityCode,
  { tone: ExplanationTone; topic?: CheckTopic; silent?: true }
> = {
  "speeds-match": { tone: "ok" },
  "speeds-mismatch": { tone: "incompatible" },
  "speeds-unknown": { tone: "unknown", topic: "speeds" },
  "freehub-supported": { tone: "ok" },
  "freehub-swap-needed": { tone: "warning" },
  "freehub-unsupported": { tone: "incompatible" },
  "freehub-unknown": { tone: "unknown", topic: "freehub" },
  "shifting-match": { tone: "ok" },
  "shifting-mismatch": { tone: "incompatible" },
  "shifting-unknown": { tone: "unknown", topic: "shifting" },
  "brake-type-match": { tone: "ok" },
  "brake-type-mismatch": { tone: "incompatible" },
  "brake-type-unknown": { tone: "unknown", topic: "brake-type" },
  "rotor-mount-match": { tone: "ok" },
  // Rim vs disc: the brake-type rule explains it.
  "rotor-mount-not-applicable": { tone: "ok", silent: true },
  "rotor-mount-adapter-needed": { tone: "warning" },
  "rotor-mount-rotors-needed": { tone: "warning" },
  "rotor-mount-unknown": { tone: "unknown", topic: "rotor-mount" },
  "front-axle-match": { tone: "ok" },
  "front-axle-mismatch": { tone: "incompatible" },
  "front-axle-unknown": { tone: "unknown", topic: "front-axle" },
  "rear-axle-match": { tone: "ok" },
  "rear-axle-mismatch": { tone: "incompatible" },
  "rear-axle-unknown": { tone: "unknown", topic: "rear-axle" },
  "tire-clearance-ok": { tone: "ok" },
  "tire-too-wide-for-frame": { tone: "incompatible" },
  "tire-clearance-unknown": { tone: "unknown", topic: "tire-clearance" },
  "tire-rim-ok": { tone: "ok" },
  "hookless-needs-tubeless-tire": { tone: "incompatible" },
  "tire-too-narrow-for-hookless-rim": { tone: "incompatible" },
  "tire-narrower-than-recommended": { tone: "warning" },
  "tire-wider-than-recommended": { tone: "warning" },
  "tire-rim-unknown": { tone: "unknown", topic: "tire-rim" },
  "tire-tubeless-unknown": { tone: "unknown", topic: "tubeless" },
  "rim-hookless-unknown": { tone: "unknown", topic: "hookless" },
  "tire-rim-range-unknown": { tone: "unknown", topic: "tire-range" },
  "cassette-capacity-ok": { tone: "ok" },
  "cassette-exceeds-derailleur-capacity": { tone: "incompatible" },
  "cassette-capacity-unknown": { tone: "unknown", topic: "cassette-capacity" },
  "candidate-slot-mismatch": { tone: "incompatible" },
};

export interface ExplainSwapInput {
  bike: Bike;
  catalog: Catalog;
  slot: Slot;
  candidate: Component;
  check: SwapCheck;
}

const TONE_RANK: Record<ExplanationTone, number> = {
  incompatible: 0,
  warning: 1,
  unknown: 2,
  ok: 3,
};

/** The bike after the swap, as `checkSwap` saw it. */
interface Context {
  slot: Slot;
  part<S extends Slot>(target: S): ComponentOf<S> | undefined;
  isIdentified(target: Slot): boolean;
  /** True when the bike records its own rotors: the rotor-mount rule then doesn't need the brakes. */
  rotorsKnown: boolean;
  frame: Bike["constraints"];
}

function makeContext({ bike, catalog, slot, candidate }: ExplainSwapInput): Context {
  return {
    slot,
    part<S extends Slot>(target: S): ComponentOf<S> | undefined {
      if (target === slot) return isComponentOf(candidate, target) ? candidate : undefined;
      const resolved = resolvePart(bike, catalog, target);
      return resolved.kind === "component" ? resolved.component : undefined;
    },
    isIdentified(target) {
      if (target === slot) return true;
      const kind = resolvePart(bike, catalog, target).kind;
      // Brakes included in an identified shift-brake system are known through that system.
      return kind === "component" || kind === "included";
    },
    rotorsKnown: bike.rotorMount !== undefined,
    frame: bike.constraints,
  };
}

/** The slot compared with the swapped one in a rule result. */
function counterpartOf(result: SwapRuleResult, slot: Slot): PartRef {
  return result.slots[0] === slot ? result.slots[1] : result.slots[0];
}

const count = (value: number): ExplanationParam => ({ type: "count", value });
const mm = (value: number): ExplanationParam => ({ type: "mm", value });

type Draft = Omit<ExplanationItem, "codes"> & { code: CompatibilityCode };

function fallback(code: CompatibilityCode): Draft[] {
  const tone = CODE_EXPLANATIONS[code].tone;
  if (tone === "warning") return [{ tone, key: "explain.fallback.warning", params: {}, code }];
  if (tone === "incompatible") {
    return [{ tone, key: "explain.fallback.incompatible", params: {}, code }];
  }
  return [];
}

/** One rule result → zero or one sentence (unknowns are grouped later). */
function draftFor(result: SwapRuleResult, code: CompatibilityCode, ctx: Context): Draft[] {
  const tone = CODE_EXPLANATIONS[code].tone;
  const other = counterpartOf(result, ctx.slot);
  const one = (key: ExplanationKey, params: Record<string, ExplanationParam> = {}): Draft[] => [
    { tone, key, params, code },
  ];
  const speedsOf = (slot: PartRef): number | undefined => {
    if (slot === "frame") return undefined;
    const part = ctx.part(slot);
    return part !== undefined && "speeds" in part.specs ? part.specs.speeds : undefined;
  };
  const brakeTypeOf = (slot: PartRef): BrakeType | undefined => {
    if (slot === "frame") return ctx.frame.brakeType;
    if (slot === "wheelset") return ctx.part("wheelset")?.specs.brakeType;
    if (slot === "brakes") return ctx.part("brakes")?.specs.brakeType;
    return undefined;
  };
  const wheels = ctx.slot === "wheelset";

  switch (code) {
    case "speeds-match":
    case "speeds-mismatch": {
      const speeds = speedsOf(ctx.slot);
      const otherSpeeds = speedsOf(other);
      if (speeds === undefined || otherSpeeds === undefined) return fallback(code);
      return code === "speeds-match"
        ? one("explain.speeds.match", { speeds: count(speeds) })
        : one("explain.speeds.mismatch", {
            speeds: count(speeds),
            otherSpeeds: count(otherSpeeds),
          });
    }
    case "freehub-supported":
    case "freehub-swap-needed":
    case "freehub-unsupported": {
      const mount = ctx.part("cassette")?.specs.mount;
      if (mount === undefined) return fallback(code);
      const base = {
        "freehub-supported": "explain.freehub.supported",
        "freehub-swap-needed": "explain.freehub.swapNeeded",
        "freehub-unsupported": "explain.freehub.unsupported",
      } as const;
      const key: ExplanationKey = `${base[code]}.${wheels ? "wheels" : "cassette"}`;
      return one(key, { mount: { type: "mount", value: mount } });
    }
    case "cassette-capacity-ok":
    case "cassette-exceeds-derailleur-capacity": {
      const largestCog = ctx.part("cassette")?.specs.largestCog;
      const maxCog = ctx.part("rearDerailleur")?.specs.maxCog;
      if (largestCog === undefined || maxCog === undefined) return fallback(code);
      return one(
        code === "cassette-capacity-ok" ? "explain.capacity.ok" : "explain.capacity.exceeded",
        {
          largestCog: count(largestCog),
          maxCog: count(maxCog),
        },
      );
    }
    case "shifting-match":
    case "shifting-mismatch": {
      const shifters = ctx.part("shifters")?.specs.shiftingSystem;
      const derailleurSlot =
        result.slots[1] === "frontDerailleur" ? "frontDerailleur" : "rearDerailleur";
      const derailleur = ctx.part(derailleurSlot)?.specs.shiftingSystem;
      if (shifters === undefined || derailleur === undefined) return fallback(code);
      if (code === "shifting-match") {
        return one("explain.shifting.match", { system: { type: "shifting", value: shifters } });
      }
      return one("explain.shifting.mismatch", {
        shifters: { type: "shifting", value: shifters },
        derailleur: { type: "shifting", value: derailleur },
      });
    }
    case "brake-type-match":
    case "brake-type-mismatch": {
      const brakeType = brakeTypeOf(ctx.slot);
      const otherBrakeType = brakeTypeOf(other);
      if (brakeType === undefined || otherBrakeType === undefined) return fallback(code);
      if (code === "brake-type-match") {
        return one("explain.brakeType.match", {
          brakeType: { type: "brakeType", value: brakeType },
        });
      }
      const key: ExplanationKey | undefined =
        ctx.slot === "wheelset"
          ? other === "frame"
            ? "explain.brakeType.mismatch.wheelsFrame"
            : "explain.brakeType.mismatch.wheelsBrakes"
          : ctx.slot === "brakes"
            ? other === "frame"
              ? "explain.brakeType.mismatch.brakesFrame"
              : "explain.brakeType.mismatch.brakesWheels"
            : undefined;
      if (key === undefined) return fallback(code);
      return one(key, {
        brakeType: { type: "brakeType", value: brakeType },
        otherBrakeType: { type: "brakeType", value: otherBrakeType },
      });
    }
    case "rotor-mount-match": {
      const rotorMount = ctx.part("wheelset")?.specs.rotorMount;
      if (rotorMount === undefined) return fallback(code);
      return one("explain.rotorMount.match", {
        rotorMount: { type: "rotorMount", value: rotorMount },
      });
    }
    case "rotor-mount-not-applicable":
      return [];
    case "rotor-mount-adapter-needed":
      return one("explain.rotorMount.adapterNeeded");
    case "rotor-mount-rotors-needed":
      return one("explain.rotorMount.rotorsNeeded");
    case "front-axle-match":
    case "front-axle-mismatch":
    case "rear-axle-match":
    case "rear-axle-mismatch": {
      const front = code.startsWith("front");
      const axle = front
        ? ctx.part("wheelset")?.specs.frontAxle
        : ctx.part("wheelset")?.specs.rearAxle;
      const frameAxle = front ? ctx.frame.frontAxle : ctx.frame.rearAxle;
      if (axle === undefined || frameAxle === undefined) return fallback(code);
      const end = front ? "front" : "rear";
      if (code.endsWith("match") && !code.endsWith("mismatch")) {
        return one(`explain.axle.${end}.match`, { axle: { type: "axle", value: axle } });
      }
      return one(`explain.axle.${end}.mismatch`, {
        axle: { type: "axle", value: axle },
        frameAxle: { type: "axle", value: frameAxle },
      });
    }
    case "tire-clearance-ok":
    case "tire-too-wide-for-frame": {
      const width = ctx.part("tires")?.specs.widthMm;
      const max = ctx.frame.maxTireWidthMm;
      if (width === undefined || max === undefined) return fallback(code);
      return one(
        code === "tire-clearance-ok" ? "explain.clearance.ok" : "explain.clearance.tooWide",
        {
          width: mm(width),
          max: mm(max),
        },
      );
    }
    case "hookless-needs-tubeless-tire":
      return one(
        wheels ? "explain.tireRim.needsTubeless.wheels" : "explain.tireRim.needsTubeless.tires",
      );
    case "tire-rim-ok":
    case "tire-too-narrow-for-hookless-rim":
    case "tire-narrower-than-recommended":
    case "tire-wider-than-recommended": {
      const width = ctx.part("tires")?.specs.widthMm;
      const range = ctx.part("wheelset")?.specs.recommendedTireWidthMm;
      if (width === undefined || range === undefined) return fallback(code);
      if (code === "tire-too-narrow-for-hookless-rim") {
        return one("explain.tireRim.tooNarrowHookless", { width: mm(width), min: mm(range.minMm) });
      }
      const key = {
        "tire-rim-ok": "explain.tireRim.ok",
        "tire-narrower-than-recommended": "explain.tireRim.narrower",
        "tire-wider-than-recommended": "explain.tireRim.wider",
      } as const;
      return one(key[code], {
        width: mm(width),
        range: { type: "mmRange", min: range.minMm, max: range.maxMm },
      });
    }
    case "speeds-unknown":
    case "freehub-unknown":
    case "shifting-unknown":
    case "brake-type-unknown":
    case "rotor-mount-unknown":
    case "front-axle-unknown":
    case "rear-axle-unknown":
    case "tire-clearance-unknown":
    case "tire-rim-unknown":
    case "tire-tubeless-unknown":
    case "rim-hookless-unknown":
    case "tire-rim-range-unknown":
    case "cassette-capacity-unknown":
      // Grouped by what is missing in `groupUnknowns`.
      return [];
    case "candidate-slot-mismatch":
      return one("explain.slotMismatch");
    default: {
      const unhandled: never = code;
      return unhandled;
    }
  }
}

/**
 * Within a tone, what matters most first: can the part go on the frame at all, then the wheel
 * interfaces, then the drivetrain. Ties keep the order of the rule results.
 */
const RULE_RANK: Record<RuleId, number> = {
  "brake-type": 0,
  "axle-standard": 1,
  "freehub-body": 2,
  "tire-clearance": 3,
  "tire-rim": 4,
  "drivetrain-speeds": 5,
  "shifting-system": 6,
  "cassette-capacity": 7,
  "rotor-mount": 8,
};
/** Rank of the merged carry-over / axles sentence: it leads what carries over (mockup). */
const LEAD_RANK = -1;

interface Positioned {
  /** `RULE_RANK` of the source rule, then index of the source result. */
  rank: number;
  index: number;
  item: ExplanationItem;
}

function settledRules(results: readonly SwapRuleResult[]): ReadonlySet<RuleId> {
  return new Set(
    results.filter((result) => result.status !== "unknown").map((result) => result.rule),
  );
}

/**
 * Brake type is checked three ways (wheels/brakes/frame): a definite answer from one of them
 * (e.g. same brake type as the frame) settles the topic, so an unknown from another pair is not
 * worth saying. Other rules compare different interfaces, so their unknowns always stand.
 */
function isSettledUnknown(result: SwapRuleResult, settled: ReadonlySet<RuleId>): boolean {
  return result.status === "unknown" && result.rule === "brake-type" && settled.has("brake-type");
}

/**
 * Unknown results become one sentence per cause: the frame is not on file, a part is not
 * identified in the catalog, or the catalog lacks a value. Each lists what could not be checked.
 */
function groupUnknowns(results: readonly SwapRuleResult[], ctx: Context): Positioned[] {
  const groups = new Map<
    string,
    { rank: number; index: number; item: ExplanationItem; topics: CheckTopic[] }
  >();
  const settled = settledRules(results);
  results.forEach((result, index) => {
    if (result.status !== "unknown" || !isCompatibilityCode(result.code)) return;
    if (isSettledUnknown(result, settled)) return;
    const code = result.code;
    const topic = CODE_EXPLANATIONS[code].topic;
    if (topic === undefined) return;
    const other = counterpartOf(result, ctx.slot);
    const counterpartKnown =
      other !== "frame" &&
      (ctx.isIdentified(other) || (result.rule === "rotor-mount" && ctx.rotorsKnown));
    const groupKey =
      other === "frame" ? "frame" : counterpartKnown ? "data" : `unidentified:${other}`;
    let group = groups.get(groupKey);
    if (group === undefined) {
      const item: ExplanationItem =
        other === "frame"
          ? { tone: "unknown", key: "explain.unknown.frame", params: {}, codes: [] }
          : groupKey === "data"
            ? { tone: "unknown", key: "explain.unknown.data", params: {}, codes: [] }
            : {
                tone: "unknown",
                key: "explain.unknown.unidentified",
                params: { part: { type: "part", value: other } },
                codes: [],
              };
      group = { rank: RULE_RANK[result.rule], index, item, topics: [] };
      groups.set(groupKey, group);
    }
    if (!group.topics.includes(topic)) group.topics.push(topic);
    if (!group.item.codes.includes(code)) group.item.codes.push(code);
  });

  return [...groups.values()].map(({ rank, index, item, topics }) => {
    const merged =
      topics.includes("front-axle") && topics.includes("rear-axle")
        ? topics.flatMap((topic): CheckTopic[] =>
            topic === "front-axle" ? ["axles"] : topic === "rear-axle" ? [] : [topic],
          )
        : topics;
    return {
      rank,
      index,
      item: { ...item, params: { ...item.params, checks: { type: "checks", value: merged } } },
    };
  });
}

function sameSentence(a: ExplanationItem, b: Draft): boolean {
  return a.key === b.key && JSON.stringify(a.params) === JSON.stringify(b.params);
}

function extraPartItem(id: ExtraPartId): ExtraPartItem {
  if (id === "rotor-adapter:centerlock-to-6-bolt") {
    return { id, key: "explain.extra.rotorAdapter", params: {} };
  }
  if (id === "rotors:6-bolt") return { id, key: "explain.extra.rotors6Bolt", params: {} };
  const mount = id.slice("freehub-body:".length) as CassetteMount; // narrowed by ExtraPartId
  return { id, key: "explain.extra.freehub", params: { mount: { type: "mount", value: mount } } };
}

/** Explain a `checkSwap` result: ordered, merged, short sentences plus the extra parts to buy. */
export function explainSwap(input: ExplainSwapInput): SwapExplanation {
  const { check, slot } = input;
  // Parts to buy only make sense for a swap that can work at all.
  const extraParts =
    check.status === "incompatible"
      ? []
      : check.extraParts.filter(isExtraPartId).map(extraPartItem);

  if (check.code !== undefined) {
    const code = isCompatibilityCode(check.code) ? check.code : "candidate-slot-mismatch";
    return {
      status: check.status,
      items: [{ tone: "incompatible", key: "explain.slotMismatch", params: {}, codes: [code] }],
      extraParts,
    };
  }
  if (check.results.length === 0) {
    return {
      status: check.status,
      items: [{ tone: "unknown", key: "explain.noRules", params: {}, codes: [] }],
      extraParts,
    };
  }

  const ctx = makeContext(input);

  // 1. One sentence per result, identical sentences merged (e.g. speeds across the drivetrain).
  const positioned: Positioned[] = [];
  check.results.forEach((result, index) => {
    if (!isCompatibilityCode(result.code)) return;
    for (const draft of draftFor(result, result.code, ctx)) {
      const existing = positioned.find((p) => sameSentence(p.item, draft));
      if (existing) {
        if (!existing.item.codes.includes(draft.code)) existing.item.codes.push(draft.code);
        continue;
      }
      positioned.push({
        rank: RULE_RANK[result.rule],
        index,
        item: { tone: draft.tone, key: draft.key, params: draft.params, codes: [draft.code] },
      });
    }
  });

  const take = (key: ExplanationKey): Positioned | undefined => {
    const at = positioned.findIndex((p) => p.item.key === key);
    return at === -1 ? undefined : positioned.splice(at, 1)[0];
  };
  const has = (key: ExplanationKey) => positioned.some((p) => p.item.key === key);

  // 2. Same information said twice: the frame mismatch wins over the brakes ↔ wheels one.
  if (has("explain.brakeType.mismatch.wheelsFrame"))
    take("explain.brakeType.mismatch.wheelsBrakes");
  if (has("explain.brakeType.mismatch.brakesFrame"))
    take("explain.brakeType.mismatch.brakesWheels");

  // 3. Both axles match → one sentence; plus freehub (and rotors) → the mockup's carry-over line.
  const front = take("explain.axle.front.match");
  const rear = take("explain.axle.rear.match");
  if (front && rear) {
    const freehub = slot === "wheelset" ? take("explain.freehub.supported.wheels") : undefined;
    const frontAxle = front.item.params.axle;
    const rearAxle = rear.item.params.axle;
    if (frontAxle && rearAxle) {
      if (freehub?.item.params.mount) {
        const rotors = take("explain.rotorMount.match");
        positioned.push({
          rank: LEAD_RANK,
          index: Math.min(front.index, freehub.index, rotors?.index ?? Infinity),
          item: {
            tone: "ok",
            key: rotors ? "explain.carryOver.wheelsRotors" : "explain.carryOver.wheels",
            params: { rear: rearAxle, mount: freehub.item.params.mount },
            codes: [
              ...front.item.codes,
              ...rear.item.codes,
              ...freehub.item.codes,
              ...(rotors?.item.codes ?? []),
            ],
          },
        });
      } else {
        positioned.push({
          rank: LEAD_RANK,
          index: front.index,
          item: {
            tone: "ok",
            key: "explain.axles.match",
            params: { front: frontAxle, rear: rearAxle },
            codes: [...front.item.codes, ...rear.item.codes],
          },
        });
      }
    }
  } else {
    if (front) positioned.push(front);
    if (rear) positioned.push(rear);
  }

  // 4. Unknowns grouped by cause, then everything sorted worst first, data order within a tone.
  positioned.push(...groupUnknowns(check.results, ctx));
  const items = positioned
    .sort(
      (a, b) =>
        TONE_RANK[a.item.tone] - TONE_RANK[b.item.tone] || a.rank - b.rank || a.index - b.index,
    )
    .map((p) => p.item);

  return { status: check.status, items, extraParts };
}

/**
 * The non-ok reason codes of a swap, in the explanation's order (worst status first, then what
 * matters most), so a one-line badge names the same main reason as the first sentence.
 */
export function rankedReasonCodes(check: SwapCheck): string[] {
  const settled = settledRules(check.results);
  const indexed = check.results.map((result, index) => ({ result, index }));
  return indexed
    .filter(({ result }) => result.status !== "ok" && !isSettledUnknown(result, settled))
    .sort(
      (a, b) =>
        TONE_RANK[a.result.status] - TONE_RANK[b.result.status] ||
        RULE_RANK[a.result.rule] - RULE_RANK[b.result.rule] ||
        a.index - b.index,
    )
    .map(({ result }) => result.code);
}
