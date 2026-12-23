import { z } from "zod";
import canyon from "../../data/bikes/canyon.json";
import { bikeBuildSchema, type BikeBuild } from "@/domain/schemas/bike-build";

let cached: readonly BikeBuild[] | undefined;

/** Every known complete bike (data/bikes). Throws if a file is invalid. */
export function getBikeBuilds(): readonly BikeBuild[] {
  cached ??= z.array(bikeBuildSchema).parse([...canyon]);
  return cached;
}
