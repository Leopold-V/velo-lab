import cockpit from "../../data/catalog/cockpit.json";
import drivetrainShimano from "../../data/catalog/drivetrain-shimano.json";
import drivetrainSram from "../../data/catalog/drivetrain-sram.json";
import tires from "../../data/catalog/tires.json";
import wheels from "../../data/catalog/wheels.json";
import { type Component, type Slot, catalogSchema } from "@/domain/schemas";

const DRIVETRAIN = [
  "cassette",
  "chain",
  "crankset",
  "rearDerailleur",
  "frontDerailleur",
  "shifters",
  "brakes",
] as const;

/** Which slots each catalog file may contain (see data/README.md). */
export const CATALOG_FILES = {
  "drivetrain-shimano": DRIVETRAIN,
  "drivetrain-sram": DRIVETRAIN,
  wheels: ["wheelset"],
  tires: ["tires"],
  cockpit: ["handlebar", "stem", "seatpost", "saddle", "pedals"],
} as const satisfies Record<string, readonly Slot[]>;

export type CatalogFileName = keyof typeof CATALOG_FILES;

/** Raw JSON content of each catalog file, before validation. */
export const RAW_CATALOG_FILES: Record<CatalogFileName, unknown> = {
  "drivetrain-shimano": drivetrainShimano,
  "drivetrain-sram": drivetrainSram,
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
