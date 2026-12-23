import { APIError, AuthenticationError, NotFoundError } from "openai";
import { describe, expect, it } from "vitest";
import { describeAiError } from "./describe-error";

describe("describeAiError", () => {
  it("gives status and provider message for API errors", () => {
    const error = new NotFoundError(404, { message: "Model not found" }, undefined, new Headers());
    expect(describeAiError(error)).toContain("status=404");
    expect(describeAiError(error)).toContain("Model not found");
  });

  it("names authentication failures", () => {
    const error = new AuthenticationError(
      401,
      { message: "Invalid key" },
      undefined,
      new Headers(),
    );
    expect(describeAiError(error)).toMatch(/AuthenticationError status=401/);
  });

  it("handles connection errors without a status", () => {
    const error = APIError.generate(undefined, undefined, "Connection error.", new Headers());
    expect(describeAiError(error)).toContain("status=none");
  });

  it("truncates long messages and flattens whitespace", () => {
    const summary = describeAiError(new Error(`a\n${"x".repeat(1000)}`));
    expect(summary.length).toBeLessThan(400);
    expect(summary).not.toContain("\n");
  });

  it("copes with non-errors", () => {
    expect(describeAiError("boom")).toBe("unknown error");
  });
});
