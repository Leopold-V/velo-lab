import type { CompatibilityStatus } from "@/domain/compatibility/types";

const REASON_LABELS: Record<string, string> = {
  "speeds-mismatch": "different speed count",
  "freehub-unsupported": "cassette mount not supported by this freehub",
  "freehub-swap-needed": "needs a different freehub body",
  "freehub-unknown": "freehub fit not confirmed",
  "cassette-exceeds-derailleur-capacity": "largest cog exceeds the derailleur capacity",
  "cassette-capacity-unknown": "derailleur capacity not confirmed",
  "shifting-mismatch": "different shifting system",
  "shifting-unknown": "shifting system not confirmed",
  "brake-type-mismatch": "brake type does not match the frame",
  "brake-type-unknown": "brake type not confirmed",
  "rotor-mount-adapter-needed": "needs a rotor adapter",
  "rotor-mount-rotors-needed": "needs new rotors",
  "rotor-mount-unknown": "rotor mount not confirmed",
  "front-axle-mismatch": "front axle does not match the fork",
  "rear-axle-mismatch": "rear axle does not match the frame",
  "front-axle-unknown": "front axle not confirmed",
  "rear-axle-unknown": "rear axle not confirmed",
  "tire-too-wide-for-frame": "wider than the frame clears",
  "tire-clearance-unknown": "frame clearance not confirmed",
  "hookless-needs-tubeless-tire": "hookless rim needs a tubeless tire",
  "tire-too-narrow-for-hookless-rim": "too narrow for this hookless rim",
  "tire-narrower-than-recommended": "narrower than the rim maker recommends",
  "tire-wider-than-recommended": "wider than the rim maker recommends",
  "tire-rim-unknown": "tire and rim fit not confirmed",
  "tire-rim-range-unknown": "rim tire range not confirmed",
  "tire-tubeless-unknown": "tubeless fit not confirmed",
  "rim-hookless-unknown": "hookless fit not confirmed",
  "speeds-unknown": "speed count not confirmed",
};

interface FitBadgeProps {
  status: CompatibilityStatus;
  /** Machine-readable codes of the non-ok rules, worst first. */
  codes: string[];
  /** Optional trailing note, e.g. "€2.62 per gram saved" (mockup). */
  suffix?: string | null;
}

/** Compatibility status: icon + words + colour, from the domain rules only. */
export function FitBadge({ status, codes, suffix }: FitBadgeProps) {
  const reason = codes.map((code) => REASON_LABELS[code]).find((label) => label !== undefined);
  const config = {
    ok: { icon: "✓", text: "Fits your bike", className: "text-positive" },
    warning: {
      icon: "⚠",
      text: reason ? `Fits, but ${reason}` : "Fits with a caveat",
      className: "text-warning",
    },
    unknown: {
      icon: "?",
      text: reason ? `Not confirmed · ${reason}` : "Fit not confirmed",
      className: "text-warning",
    },
    incompatible: {
      icon: "✕",
      text: reason ? `Doesn't fit · ${reason}` : "Doesn't fit",
      className: "text-negative",
    },
  }[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${config.className}`}
    >
      <span aria-hidden="true" className="font-mono">
        {config.icon}
      </span>
      {config.text}
      {suffix ? <span>· {suffix}</span> : null}
    </span>
  );
}
