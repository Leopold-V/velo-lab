import type { Slot } from "@/domain/schemas";
import type { MessageKey } from "@/lib/i18n";

export const SLOT_LABEL_KEYS: Record<Slot, MessageKey> = {
  wheelset: "slot.wheelset",
  tires: "slot.tires",
  cassette: "slot.cassette",
  chain: "slot.chain",
  crankset: "slot.crankset",
  rearDerailleur: "slot.rearDerailleur",
  frontDerailleur: "slot.frontDerailleur",
  shifters: "slot.shifters",
  brakes: "slot.brakes",
  handlebar: "slot.handlebar",
  stem: "slot.stem",
  seatpost: "slot.seatpost",
  saddle: "slot.saddle",
  pedals: "slot.pedals",
};
