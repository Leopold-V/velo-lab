import type {
  CheckTopic,
  ExplanationItem,
  ExplanationParam,
  ExtraPartItem,
  PartRef,
} from "@/domain/explanations";
import { formatMillimetreRange, formatMillimetres } from "@/domain/format";
import type {
  AxleStandard,
  BrakeType,
  CassetteMount,
  RotorMount,
  ShiftingSystem,
} from "@/domain/schemas";
import type { Locale, MessageKey } from "./i18n";

/**
 * Renders the language-free swap explanations of `src/domain/explanations.ts` for one locale.
 * Takes `t` instead of importing the client i18n context, so a server route (the future
 * `/api/explain`) can render the same deterministic text the model is asked to rephrase.
 */
export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

const TOPIC_KEYS: Record<CheckTopic, MessageKey> = {
  speeds: "check.speeds",
  freehub: "check.freehub",
  "cassette-capacity": "check.cassette-capacity",
  shifting: "check.shifting",
  "brake-type": "check.brake-type",
  "rotor-mount": "check.rotor-mount",
  "front-axle": "check.front-axle",
  "rear-axle": "check.rear-axle",
  axles: "check.axles",
  "tire-clearance": "check.tire-clearance",
  "tire-rim": "check.tire-rim",
  tubeless: "check.tubeless",
  hookless: "check.hookless",
  "tire-range": "check.tire-range",
};

const PART_KEYS: Record<PartRef, MessageKey> = {
  frame: "partRef.frame",
  wheelset: "partRef.wheelset",
  tires: "partRef.tires",
  cassette: "partRef.cassette",
  chain: "partRef.chain",
  crankset: "partRef.crankset",
  rearDerailleur: "partRef.rearDerailleur",
  frontDerailleur: "partRef.frontDerailleur",
  shifters: "partRef.shifters",
  brakes: "partRef.brakes",
  handlebar: "partRef.handlebar",
  stem: "partRef.stem",
  seatpost: "partRef.seatpost",
  saddle: "partRef.saddle",
  pedals: "partRef.pedals",
};

export const AXLE_KEYS: Record<AxleStandard, MessageKey> = {
  "qr-100": "std.axle.qr-100",
  "qr-130": "std.axle.qr-130",
  "qr-135": "std.axle.qr-135",
  "thru-12x100": "std.axle.thru-12x100",
  "thru-15x100": "std.axle.thru-15x100",
  "thru-12x142": "std.axle.thru-12x142",
};

export const MOUNT_KEYS: Record<CassetteMount, MessageKey> = {
  "shimano-hg-10": "std.mount.shimano-hg-10",
  "shimano-hg-11": "std.mount.shimano-hg-11",
  "shimano-hg-l2-12": "std.mount.shimano-hg-l2-12",
  "sram-xdr": "std.mount.sram-xdr",
  "campagnolo-fw": "std.mount.campagnolo-fw",
  "campagnolo-n3w": "std.mount.campagnolo-n3w",
};

export const SHIFTING_KEYS: Record<ShiftingSystem, MessageKey> = {
  "shimano-mech-10": "std.shifting.shimano-mech-10",
  "shimano-mech-11": "std.shifting.shimano-mech-11",
  "shimano-mech-12": "std.shifting.shimano-mech-12",
  "shimano-di2-11": "std.shifting.shimano-di2-11",
  "shimano-di2-12": "std.shifting.shimano-di2-12",
  "sram-mech-10": "std.shifting.sram-mech-10",
  "sram-mech-11": "std.shifting.sram-mech-11",
  "sram-etap-11": "std.shifting.sram-etap-11",
  "sram-axs-12": "std.shifting.sram-axs-12",
  "campagnolo-mech-11": "std.shifting.campagnolo-mech-11",
  "campagnolo-mech-12": "std.shifting.campagnolo-mech-12",
  "campagnolo-eps-12": "std.shifting.campagnolo-eps-12",
  "campagnolo-wireless-12": "std.shifting.campagnolo-wireless-12",
};

export const BRAKE_TYPE_KEYS: Record<BrakeType, MessageKey> = {
  disc: "std.brakeType.disc",
  rim: "std.brakeType.rim",
};

export const ROTOR_MOUNT_KEYS: Record<RotorMount, MessageKey> = {
  centerlock: "std.rotorMount.centerlock",
  "6-bolt": "std.rotorMount.6-bolt",
};

function formatParam(param: ExplanationParam, t: Translate, locale: Locale): string {
  switch (param.type) {
    case "count":
      return new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-GB").format(param.value);
    case "mm":
      return formatMillimetres(param.value, locale);
    case "mmRange":
      return formatMillimetreRange(param.min, param.max, locale);
    case "axle":
      return t(AXLE_KEYS[param.value]);
    case "mount":
      return t(MOUNT_KEYS[param.value]);
    case "shifting":
      return t(SHIFTING_KEYS[param.value]);
    case "brakeType":
      return t(BRAKE_TYPE_KEYS[param.value]);
    case "rotorMount":
      return t(ROTOR_MOUNT_KEYS[param.value]);
    case "part":
      return t(PART_KEYS[param.value]);
    case "checks":
      return new Intl.ListFormat(locale, { style: "long", type: "conjunction" }).format(
        param.value.map((topic) => t(TOPIC_KEYS[topic])),
      );
  }
}

function render(
  key: MessageKey,
  params: Record<string, ExplanationParam>,
  t: Translate,
  locale: Locale,
): string {
  const vars = Object.fromEntries(
    Object.entries(params).map(([name, param]) => [name, formatParam(param, t, locale)]),
  );
  return t(key, vars);
}

/** One explanation sentence in the rider's language. */
export function renderExplanationItem(item: ExplanationItem, t: Translate, locale: Locale): string {
  return render(item.key, item.params, t, locale);
}

/** One "you'll also need" line, e.g. "Corps de roue libre SRAM XDR (vendu séparément)". */
export function renderExtraPart(item: ExtraPartItem, t: Translate, locale: Locale): string {
  return render(item.key, item.params, t, locale);
}
