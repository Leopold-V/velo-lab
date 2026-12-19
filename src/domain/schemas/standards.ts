import { z } from "zod";

/**
 * Shared technical standards used by component specs and frame constraints.
 * Value names are our own machine-readable slugs (the spec does not fix them).
 */

export const brakeTypeSchema = z.enum(["rim", "disc"]);
export type BrakeType = z.infer<typeof brakeTypeSchema>;

export const rotorMountSchema = z.enum(["centerlock", "6-bolt"]);
export type RotorMount = z.infer<typeof rotorMountSchema>;

/**
 * Axle standard, including spacing: "qr-130" = 9 mm quick release, 130 mm rear spacing;
 * "thru-12x142" = 12 mm thru-axle, 142 mm spacing.
 */
export const axleStandardSchema = z.enum([
  "qr-100",
  "qr-130",
  "qr-135",
  "thru-12x100",
  "thru-15x100",
  "thru-12x142",
]);
export type AxleStandard = z.infer<typeof axleStandardSchema>;

/**
 * How a cassette mounts on a freehub body. A wheelset lists every mount its freehub accepts,
 * so cross-compatibility (e.g. a freehub that takes two standards) comes from sourced data,
 * not from hard-coded rules.
 */
export const cassetteMountSchema = z.enum([
  "shimano-hg-10", // Shimano/SRAM HG 8–10 speed road
  "shimano-hg-11", // Shimano/SRAM HG 11 speed road
  "shimano-hg-l2-12", // Shimano HG L2: 12-speed-only road body (e.g. Dura-Ace WH-R9270); no 11-speed cassettes
  "sram-xdr",
  "campagnolo-fw", // classic Campagnolo freehub (9–12 speed)
  "campagnolo-n3w",
]);
export type CassetteMount = z.infer<typeof cassetteMountSchema>;

/**
 * Shifting system/protocol: brand, actuation and speeds. Shifters and derailleurs must share it.
 * "mech" = cable-actuated; "di2"/"eps" = wired or semi-wireless electronic; "axs" = SRAM wireless.
 */
export const shiftingSystemSchema = z.enum([
  "shimano-mech-10",
  "shimano-mech-11",
  "shimano-mech-12",
  "shimano-di2-11",
  "shimano-di2-12",
  "sram-mech-10",
  "sram-mech-11",
  "sram-etap-11",
  "sram-axs-12",
  "campagnolo-mech-11",
  "campagnolo-mech-12",
  "campagnolo-eps-12",
  "campagnolo-wireless-12",
]);
export type ShiftingSystem = z.infer<typeof shiftingSystemSchema>;

/** Number of rear cogs. Road drivetrains in scope: 8–13 speed. */
export const speedsSchema = z.number().int().min(8).max(13);

/** A positive measurement in millimetres. */
export const millimetresSchema = z.number().positive().finite();

/** Inclusive tire width range in mm, e.g. recommended tire widths for a rim. */
export const widthRangeSchema = z
  .object({ minMm: millimetresSchema, maxMm: millimetresSchema })
  .refine((range) => range.minMm <= range.maxMm, {
    message: "minMm must be less than or equal to maxMm",
  });
export type WidthRange = z.infer<typeof widthRangeSchema>;
