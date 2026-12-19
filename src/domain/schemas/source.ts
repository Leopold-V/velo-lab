import { z } from "zod";

/** ISO 8601 calendar date ("2026-12-19") or date-time with offset ("2026-12-19T10:00:00Z"). */
export const isoDateSchema = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);

/** Where a weight, spec or price was read from (docs/SPEC.md §7). */
export const sourceSchema = z.object({
  url: z.url({ protocol: /^https?$/ }),
  retrievedAt: isoDateSchema,
  note: z.string().min(1).optional(),
});

export type Source = z.infer<typeof sourceSchema>;
