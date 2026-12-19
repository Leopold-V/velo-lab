import OpenAI from "openai";
import { getServerEnv } from "@/lib/env";

/**
 * Nebius Token Factory client (OpenAI-compatible API).
 * Server-only: call it from route handlers or server actions, never from the browser.
 */
let client: OpenAI | undefined;

export function getTokenFactoryClient(): OpenAI {
  if (!client) {
    const env = getServerEnv();
    client = new OpenAI({ apiKey: env.NEBIUS_API_KEY, baseURL: env.NEBIUS_BASE_URL });
  }
  return client;
}
