import type { Identification } from "./identification";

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
  },
  {
    slot: "wheelset",
    brand: "Zipp",
    model: "303 S",
    modelCode: null,
    speeds: null,
    confidence: "high",
    evidence: "'303 S' decal on rim",
  },
  {
    slot: "tires",
    brand: "Continental",
    model: "Grand Prix 5000 S TR 28",
    modelCode: null,
    speeds: null,
    confidence: "medium",
    evidence: "sidewall text partly hidden by the fork",
  },
  {
    slot: "cassette",
    brand: "SRAM",
    model: "Force XG-1270",
    modelCode: null,
    speeds: 12,
    confidence: "low",
    evidence: "range markings not readable at this angle",
  },
  {
    slot: "crankset",
    brand: "SRAM",
    model: "Force 48/35",
    modelCode: null,
    speeds: 12,
    confidence: "high",
    evidence: "'48/35' printed on chainring",
  },
  {
    slot: "saddle",
    brand: "Fizik",
    model: "Vento Argo R5",
    modelCode: null,
    speeds: null,
    confidence: "high",
    evidence: "'VENTO ARGO' on saddle side",
  },
  {
    slot: "handlebar",
    brand: "Ritchey",
    model: "Comp Streem",
    modelCode: null,
    speeds: null,
    confidence: "medium",
    evidence: "'COMP STREEM' near the stem clamp",
  },
  {
    slot: "pedals",
    brand: "Shimano",
    model: "105",
    modelCode: "PD-R7000",
    speeds: null,
    confidence: "high",
    evidence: "'PD-R7000' engraved on pedal body",
  },
];
