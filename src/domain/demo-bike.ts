import type { Bike } from "@/domain/schemas";

/**
 * Demo garage bike shown until photo onboarding lands (SPEC §6.2): a realistic SRAM Force AXS
 * build assembled only from catalog entries. Shifters and brakes stay unknown: SRAM sells them as
 * combined shift-brake systems and the catalog has no separate entries yet (docs/HANDOFF.md §5),
 * so they are excluded from totals rather than guessed.
 */
export const DEMO_BIKE: Bike = {
  id: "demo-force-axs",
  name: "Demo bike · SRAM Force AXS",
  constraints: {
    brakeType: "disc",
    frontAxle: "thru-12x100",
    rearAxle: "thru-12x142",
    maxTireWidthMm: 32,
  },
  parts: {
    wheelset: { componentId: "zipp-303-s" },
    tires: { componentId: "continental-grand-prix-5000-s-tr-28" },
    cassette: { componentId: "sram-force-xg-1270-e1-10-30" },
    chain: { componentId: "sram-force-e1-chain" },
    crankset: { componentId: "sram-force-e1-crankset-48-35-172-5" },
    rearDerailleur: { componentId: "sram-force-axs-e1-rd" },
    frontDerailleur: { componentId: "sram-force-axs-e1-fd" },
    shifters: { unknown: true, label: "SRAM AXS shift-brake levers" },
    brakes: { unknown: true, label: "SRAM hydraulic disc calipers" },
    handlebar: { componentId: "ritchey-comp-streem-42" },
    stem: { componentId: "ritchey-wcs-c220-84d-100" },
    seatpost: { componentId: "ritchey-wcs-1-bolt-seatpost-27-2-350" },
    saddle: { componentId: "fizik-vento-argo-r5-140" },
    pedals: { componentId: "shimano-pd-r7000" },
  },
};
