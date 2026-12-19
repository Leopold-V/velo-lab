import { formatMillimetreRange, formatMillimetres } from "@/domain/format";
import type {
  AxleStandard,
  BrakeType,
  CassetteMount,
  RotorMount,
  ShiftingSystem,
} from "@/domain/schemas";
import {
  AXLE_KEYS,
  BRAKE_TYPE_KEYS,
  MOUNT_KEYS,
  ROTOR_MOUNT_KEYS,
  SHIFTING_KEYS,
  type Translate,
} from "./explanation-text";
import type { Locale, MessageKey } from "./i18n";

/** Spec keys whose values are a catalog standard, with the label of each value. */
const STANDARD_LABELS: Record<string, Record<string, MessageKey>> = {
  frontAxle: AXLE_KEYS satisfies Record<AxleStandard, MessageKey>,
  rearAxle: AXLE_KEYS,
  mount: MOUNT_KEYS satisfies Record<CassetteMount, MessageKey>,
  alsoFits: MOUNT_KEYS,
  freehubBodies: MOUNT_KEYS,
  alternativeFreehubBodies: MOUNT_KEYS,
  shiftingSystem: SHIFTING_KEYS satisfies Record<ShiftingSystem, MessageKey>,
  brakeType: BRAKE_TYPE_KEYS satisfies Record<BrakeType, MessageKey>,
  rotorMount: ROTOR_MOUNT_KEYS satisfies Record<RotorMount, MessageKey>,
};

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * A component spec value as readable text for one locale (compare table, catalog): standards get
 * their names ("12 × 142 mm thru-axle", "Shimano HG"), booleans yes/no, lengths "28 mm", ranges
 * "25–32 mm". Unknown shapes fall back to the raw value; never invents anything.
 */
export function formatSpecValue(key: string, value: unknown, t: Translate, locale: Locale): string {
  if (value === undefined || value === null) return "—";
  if (typeof value === "boolean") return t(value ? "spec.yes" : "spec.no");
  if (Array.isArray(value)) {
    return value.map((item) => formatSpecValue(key, item, t, locale)).join(" / ");
  }
  if (typeof value === "number") {
    return key.endsWith("Mm")
      ? formatMillimetres(value, locale)
      : new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-GB").format(value);
  }
  if (typeof value === "string") {
    const labelKey = STANDARD_LABELS[key]?.[value];
    return labelKey ? capitalize(t(labelKey)) : value;
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.minMm === "number" && typeof record.maxMm === "number") {
      return formatMillimetreRange(record.minMm, record.maxMm, locale);
    }
    if (key === "integratedBrakes") {
      return [
        formatSpecValue("brakeType", record.brakeType, t, locale),
        record.rotorMount === undefined
          ? null
          : formatSpecValue("rotorMount", record.rotorMount, t, locale),
      ]
        .filter((part): part is string => part !== null)
        .join(" · ");
    }
    return Object.values(record)
      .map((item) => formatSpecValue(key, item, t, locale))
      .join(" – ");
  }
  return String(value);
}
