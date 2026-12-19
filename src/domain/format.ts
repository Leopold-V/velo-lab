/** Number formatting for the UI (velo-lab-ui skill: units, true minus, thousands separators). */

const grams = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 });

export function formatGrams(value: number): string {
  return `${grams.format(Math.round(value))} g`;
}

/** Signed delta, e.g. "−420 g" / "+135 g" / "±0 g". */
export function formatGramDelta(value: number): string {
  if (Math.round(value) === 0) return "±0 g";
  const sign = value < 0 ? "−" : "+";
  return `${sign}${grams.format(Math.abs(Math.round(value)))} g`;
}

export function formatKg(gramsValue: number): string {
  return `${(gramsValue / 1000).toFixed(2)} kg`;
}

const euros = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export function formatEur(value: number): string {
  return euros.format(value);
}

/** Signed price delta, e.g. "+€1,099" / "−€40". */
export function formatEurDelta(value: number): string {
  if (Math.round(value) === 0) return "±€0";
  const sign = value < 0 ? "−" : "+";
  return `${sign}${euros.format(Math.abs(value))}`;
}
