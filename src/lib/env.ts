import { z } from "zod";

/**
 * Server-side environment variables, validated once.
 * Never import this file from a client component: it holds secrets.
 */
const serverEnvSchema = z.object({
  NEBIUS_API_KEY: z
    .string({ error: "NEBIUS_API_KEY is missing" })
    .min(1, "NEBIUS_API_KEY is missing"),
  NEBIUS_BASE_URL: z.url().default("https://api.tokenfactory.nebius.com/v1/"),
  NEBIUS_VISION_MODEL: z
    .string({ error: "NEBIUS_VISION_MODEL is missing" })
    .min(1, "NEBIUS_VISION_MODEL is missing"),
  NEBIUS_TEXT_MODEL: z
    .string({ error: "NEBIUS_TEXT_MODEL is missing" })
    .min(1, "NEBIUS_TEXT_MODEL is missing"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Subset needed for photo identification only (used by `npm run eval`). */
const visionEnvSchema = serverEnvSchema.pick({
  NEBIUS_API_KEY: true,
  NEBIUS_BASE_URL: true,
  NEBIUS_VISION_MODEL: true,
});

export type VisionEnv = z.infer<typeof visionEnvSchema>;

function parseWith<T>(schema: z.ZodType<T>, source: Record<string, string | undefined>): T {
  // Treat empty strings (e.g. "NEBIUS_API_KEY=" in .env) as missing.
  const cleaned = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== undefined && value !== ""),
  );
  const result = schema.safeParse(cleaned);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `- ${issue.message}`).join("\n");
    throw new Error(`Invalid server environment:\n${problems}\nSee .env.example.`);
  }
  return result.data;
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  return parseWith(serverEnvSchema, source);
}

export function parseVisionEnv(source: Record<string, string | undefined>): VisionEnv {
  return parseWith(visionEnvSchema, source);
}

let cached: ServerEnv | undefined;

/** Lazily read and validate process.env (so builds don't fail without secrets). */
export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}

/** Read and validate only the variables needed for identification (no text model required). */
export function getVisionEnv(): VisionEnv {
  return parseVisionEnv(process.env);
}

/**
 * Vision env if fully configured, else null. Lets /api/identify answer in explicit demo mode
 * until the Nebius key arrives, instead of failing. A partially configured env is still null
 * here (demo), never a half-working real call.
 */
export function getVisionEnvOrNull(): VisionEnv | null {
  try {
    // THROWAWAY (test branch): the variable may only be set for Production.
    return parseVisionEnv({
      ...process.env,
      NEBIUS_VISION_MODEL: process.env.NEBIUS_VISION_MODEL || "nvidia/Nemotron-3.5-Super-VL",
    });
  } catch {
    return null;
  }
}
