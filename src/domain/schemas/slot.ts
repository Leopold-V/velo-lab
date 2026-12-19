import { z } from "zod";

/** The 14 component slots of a road bike (docs/SPEC.md §7). */
export const SLOTS = [
  "wheelset",
  "tires",
  "cassette",
  "chain",
  "crankset",
  "rearDerailleur",
  "frontDerailleur",
  "shifters",
  "brakes",
  "handlebar",
  "stem",
  "seatpost",
  "saddle",
  "pedals",
] as const;

export const slotSchema = z.enum(SLOTS);

export type Slot = z.infer<typeof slotSchema>;
