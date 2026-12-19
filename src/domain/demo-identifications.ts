import type { Identification, RotorObservation } from "./identification";

/**
 * Simulated VLM output on the demo SRAM Force AXS bike, used by /api/identify demo mode
 * (no Nebius key configured) and as the standalone /review fallback. Deliberately realistic:
 * most parts read cleanly, the tire is a "likely", and the cassette range could not be read,
 * so matching stays ambiguous and the rider is asked. Always labelled demo in the UI.
 */
export const DEMO_IDENTIFICATIONS: Identification[] = [
  {
    slot: "rearDerailleur",
    brand: "SRAM",
    model: "Force AXS",
    modelCode: "RD-FRC-E-E1",
    speeds: 12,
    confidence: "high",
    evidence: "'FORCE' text on derailleur body",
    position: { x: 0.29, y: 0.74 },
  },
  {
    slot: "shifters",
    brand: "SRAM",
    model: "Force AXS HRD",
    modelCode: null,
    speeds: 12,
    confidence: "high",
    evidence: "'FORCE' and 'AXS' on the hydraulic lever hoods",
    position: { x: 0.79, y: 0.3 },
  },
  {
    slot: "wheelset",
    brand: "Zipp",
    model: "303 S",
    modelCode: null,
    speeds: null,
    confidence: "high",
    evidence: "'303 S' decal on rim",
    position: { x: 0.26, y: 0.66 },
  },
  {
    slot: "tires",
    brand: "Continental",
    model: "Grand Prix 5000 S TR 28",
    modelCode: null,
    speeds: null,
    confidence: "medium",
    evidence: "sidewall text partly hidden by the fork",
    position: { x: 0.74, y: 0.6 },
  },
  {
    slot: "cassette",
    brand: "SRAM",
    model: "Force XG-1270",
    modelCode: null,
    speeds: 12,
    confidence: "low",
    evidence: "range markings not readable at this angle",
    position: { x: 0.255, y: 0.66 },
  },
  {
    slot: "crankset",
    brand: "SRAM",
    model: "Force 48/35",
    modelCode: null,
    speeds: 12,
    confidence: "high",
    evidence: "'48/35' printed on chainring",
    position: { x: 0.46, y: 0.66 },
  },
  {
    slot: "saddle",
    brand: "Fizik",
    model: "Vento Argo R5",
    modelCode: null,
    speeds: null,
    confidence: "high",
    evidence: "'VENTO ARGO' on saddle side",
    position: { x: 0.4, y: 0.23 },
  },
  {
    slot: "handlebar",
    brand: "Ritchey",
    model: "Comp Streem",
    modelCode: null,
    speeds: null,
    confidence: "medium",
    evidence: "'COMP STREEM' near the stem clamp",
    position: { x: 0.76, y: 0.3 },
  },
  {
    slot: "pedals",
    brand: "Shimano",
    model: "105",
    modelCode: "PD-R7000",
    speeds: null,
    confidence: "high",
    evidence: "'PD-R7000' engraved on pedal body",
    position: { x: 0.51, y: 0.76 },
  },
];

/**
 * Simulated close-up reading for demo mode: the targeted part, read surely this time.
 * The cassette range — unreadable on the whole-bike shot — resolves to 10-30.
 */
/** Simulated rotor observation on the demo bike (Center Lock, like the Zipp 303 S hubs). */
export const DEMO_ROTOR_OBSERVATION: RotorObservation = {
  mount: "centerlock",
  confidence: "medium",
  evidence: "Splined lockring visible at the centre of the front rotor",
};

export function demoCloseUpIdentification(slot: Identification["slot"]): Identification[] {
  const base = DEMO_IDENTIFICATIONS.find((item) => item.slot === slot);
  if (!base) return [];
  if (slot === "cassette") {
    return [
      {
        ...base,
        model: "Force XG-1270 10-30",
        confidence: "high",
        evidence: "'10-30' read on the largest cog, close-up (simulated)",
        position: null,
      },
    ];
  }
  return [{ ...base, confidence: "high", position: null }];
}
