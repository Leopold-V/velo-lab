import cockpit from "../../data/catalog/cockpit.json";
import drivetrain from "../../data/catalog/drivetrain.json";
import tires from "../../data/catalog/tires.json";
import wheels from "../../data/catalog/wheels.json";
import { type Component, type Slot, catalogSchema } from "@/domain/schemas";

/** Which slots each catalog file may contain (see data/README.md). */
export const CATALOG_FILES = {
  drivetrain: [
    "cassette",
    "chain",
    "crankset",
    "rearDerailleur",
    "frontDerailleur",
    "shifters",
    "brakes",
  ],
  wheels: ["wheelset"],
  tires: ["tires"],
  cockpit: ["handlebar", "stem", "seatpost", "saddle", "pedals"],
} as const satisfies Record<string, readonly Slot[]>;

export type CatalogFileName = keyof typeof CATALOG_FILES;

/** Raw JSON content of each catalog file, before validation. */
export const RAW_CATALOG_FILES: Record<CatalogFileName, unknown> = {
  drivetrain,
  wheels,
  tires,
  cockpit,
};

let cached: readonly Component[] | undefined;

/** The validated catalog (all files merged). Throws if any file is invalid. */
export function getCatalog(): readonly Component[] {
  cached ??= catalogSchema.parse(Object.values(RAW_CATALOG_FILES).flat());
  return cached;
}
