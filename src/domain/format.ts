/** Number formatting for the UI (velo-lab-ui skill: units, true minus, thousands separators). */

export type FormatLocale = "fr" | "en";

const intlLocale = (locale: FormatLocale) => (locale === "fr" ? "fr-FR" : "en-GB");

function gramsFormatter(locale: FormatLocale) {
  return new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: 0 });
}

export function formatGrams(value: number, locale: FormatLocale = "en"): string {
  return `${gramsFormatter(locale).format(Math.round(value))} g`;
}

/** Signed delta, e.g. "−420 g" / "+135 g" / "±0 g". */
export function formatGramDelta(value: number, locale: FormatLocale = "en"): string {
  if (Math.round(value) === 0) return "±0 g";
  const sign = value < 0 ? "−" : "+";
  return `${sign}${gramsFormatter(locale).format(Math.abs(Math.round(value)))} g`;
}

export function formatKg(gramsValue: number, locale: FormatLocale = "en"): string {
  const text = new Intl.NumberFormat(intlLocale(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(gramsValue / 1000);
  return `${text} kg`;
}

function eurosFormatter(locale: FormatLocale) {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
}

export function formatEur(value: number, locale: FormatLocale = "en"): string {
  return eurosFormatter(locale).format(value);
}

/** Signed price delta, e.g. "+€1,099" / "−40 €" in French. */
export function formatEurDelta(value: number, locale: FormatLocale = "en"): string {
  if (Math.round(value) === 0) return locale === "fr" ? "±0 €" : "±€0";
  const sign = value < 0 ? "−" : "+";
  return `${sign}${eurosFormatter(locale).format(Math.abs(value))}`;
}

/** Euros per gram saved, e.g. "€2.62" / "2,62 €". */
export function formatEurPerGram(value: number, locale: FormatLocale = "en"): string {
  return new Intl.NumberFormat(intlLocale(locale), {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function millimetresFormatter(locale: FormatLocale) {
  return new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: 1 });
}

/** A length from the catalog, e.g. "28 mm" / "27,5 mm" in French. */
export function formatMillimetres(value: number, locale: FormatLocale = "en"): string {
  return `${millimetresFormatter(locale).format(value)} mm`;
}

/** An inclusive range, e.g. "25–32 mm". */
export function formatMillimetreRange(
  min: number,
  max: number,
  locale: FormatLocale = "en",
): string {
  const format = millimetresFormatter(locale);
  return `${format.format(min)}–${format.format(max)} mm`;
}
