import { APIError } from "openai";

const MAX_MESSAGE_CHARS = 300;

/**
 * One-line, log-safe summary of a failed Token Factory call: error class, HTTP status and the
 * provider's message (e.g. "model not found", "invalid api key"). It never contains the request
 * body, so no photo data reaches the logs (SPEC §8.3).
 */
export function describeAiError(error: unknown): string {
  if (error instanceof APIError) {
    const message = (error.message || "").replace(/\s+/g, " ").slice(0, MAX_MESSAGE_CHARS);
    return `${error.constructor.name} status=${error.status ?? "none"} message="${message}"`;
  }
  if (error instanceof Error) {
    const message = error.message.replace(/\s+/g, " ").slice(0, MAX_MESSAGE_CHARS);
    return `${error.name} message="${message}"`;
  }
  return "unknown error";
}
