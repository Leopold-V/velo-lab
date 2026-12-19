import OpenAI from "openai";
import { getServerEnv } from "@/lib/env";

/**
 * Nebius Token Factory client (OpenAI-compatible API).
 * Server-only: call it from route handlers or server actions, never from the browser.
 */
let client: OpenAI | undefined;

export interface TokenFactoryConfig {
  NEBIUS_API_KEY: string;
  NEBIUS_BASE_URL: string;
}

/** Build a client from explicit config (e.g. scripts that only need the vision model). */
export function createTokenFactoryClient(config: TokenFactoryConfig): OpenAI {
  return new OpenAI({ apiKey: config.NEBIUS_API_KEY, baseURL: config.NEBIUS_BASE_URL });
}

export function getTokenFactoryClient(): OpenAI {
  client ??= createTokenFactoryClient(getServerEnv());
  return client;
}
