import { z } from "zod";
import { isoDateSchema } from "./source";

/** A retailer price for one component (docs/SPEC.md §7, §10). */
export const priceOfferSchema = z.object({
  componentId: z.string().min(1),
  retailer: z.string().min(1),
  priceEur: z.number().positive().finite(),
  shippingEur: z.number().nonnegative().finite().optional(),
  url: z.url({ protocol: /^https?$/ }),
  retrievedAt: isoDateSchema,
});

export type PriceOffer = z.infer<typeof priceOfferSchema>;
