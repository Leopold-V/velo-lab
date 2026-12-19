import { describe, expect, it } from "vitest";
import { parseServerEnv, parseVisionEnv } from "@/lib/env";

const valid = {
  NEBIUS_API_KEY: "test-key",
  NEBIUS_VISION_MODEL: "vision-model",
  NEBIUS_TEXT_MODEL: "text-model",
};

describe("parseServerEnv", () => {
  it("accepts a complete environment and applies the default base URL", () => {
    const env = parseServerEnv(valid);
    expect(env.NEBIUS_BASE_URL).toBe("https://api.tokenfactory.nebius.com/v1/");
    expect(env.NEBIUS_API_KEY).toBe("test-key");
  });

  it("treats empty strings as missing", () => {
    expect(() => parseServerEnv({ ...valid, NEBIUS_API_KEY: "" })).toThrow(
      /NEBIUS_API_KEY is missing/,
    );
  });

  it("lists every missing variable", () => {
    expect(() => parseServerEnv({})).toThrow(/NEBIUS_VISION_MODEL is missing/);
  });

  it("rejects an invalid base URL", () => {
    expect(() => parseServerEnv({ ...valid, NEBIUS_BASE_URL: "not a url" })).toThrow();
  });
});

describe("parseVisionEnv", () => {
  it("does not require the text model", () => {
    const env = parseVisionEnv({ NEBIUS_API_KEY: "test-key", NEBIUS_VISION_MODEL: "vision-model" });
    expect(env.NEBIUS_VISION_MODEL).toBe("vision-model");
    expect(env.NEBIUS_BASE_URL).toBe("https://api.tokenfactory.nebius.com/v1/");
  });

  it("reports a missing key and vision model", () => {
    expect(() => parseVisionEnv({})).toThrow(/NEBIUS_API_KEY is missing[\s\S]*NEBIUS_VISION_MODEL/);
  });
});
