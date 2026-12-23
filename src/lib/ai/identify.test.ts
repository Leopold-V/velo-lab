import type {
  ChatCompletion,
  ChatCompletionCreateParamsNonStreaming,
} from "openai/resources/chat/completions";
import { describe, expect, it, vi } from "vitest";
import {
  type ChatCompletionsClient,
  buildIdentifyMessages,
  identifyComponents,
  parseIdentifyAnswer,
} from "@/lib/ai/identify";
import { IDENTIFY_SYSTEM_PROMPT } from "@/lib/ai/prompts/identify";

const jpeg = (byte: number) => ({
  data: new Uint8Array([0xff, 0xd8, byte]),
  mimeType: "image/jpeg" as const,
});

const validAnswer = JSON.stringify({
  identifications: [
    {
      slot: "crankset",
      brand: "Shimano",
      model: "Ultegra R8100",
      modelCode: "FC-R8100",
      speeds: 12,
      confidence: "high",
      evidence: "'ULTEGRA' printed on the crank arm, photo 1",
    },
  ],
});

function completion(
  content: string | null,
  usage = { prompt_tokens: 1000, completion_tokens: 100, total_tokens: 1100 },
): ChatCompletion {
  return {
    id: "cmpl-test",
    object: "chat.completion",
    created: 0,
    model: "test-model",
    choices: [
      {
        index: 0,
        finish_reason: "stop",
        logprobs: null,
        message: { role: "assistant", content, refusal: null },
      },
    ],
    usage,
  };
}

function mockClient(...answers: ChatCompletion[]) {
  const create = vi.fn<(body: ChatCompletionCreateParamsNonStreaming) => Promise<ChatCompletion>>();
  for (const answer of answers) create.mockResolvedValueOnce(answer);
  const client: ChatCompletionsClient = { chat: { completions: { create } } };
  return { client, create };
}

/** A fake clock that advances 500 ms on every call. */
function fakeClock() {
  let t = 0;
  return () => (t += 500);
}

describe("buildIdentifyMessages", () => {
  it("sends the system prompt, then text and every image as base64 data URLs", () => {
    const messages = buildIdentifyMessages({ wholeBike: jpeg(1), closeUps: [jpeg(2), jpeg(3)] });
    expect(messages[0]).toEqual({ role: "system", content: IDENTIFY_SYSTEM_PROMPT });
    const user = messages[1];
    expect(user?.role).toBe("user");
    const content = user?.content;
    if (!Array.isArray(content)) throw new Error("expected content parts");
    expect(content[0]?.type).toBe("text");
    const urls = content.flatMap((part) => (part.type === "image_url" ? [part.image_url.url] : []));
    expect(urls).toHaveLength(3);
    expect(urls[0]).toBe(
      `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 1]).toString("base64")}`,
    );
  });

  it("describes the whole bike first and the close-ups after", () => {
    const content = buildIdentifyMessages({ wholeBike: jpeg(1), closeUps: [jpeg(2)] })[1]?.content;
    if (!Array.isArray(content) || content[0]?.type !== "text") throw new Error("expected text");
    expect(content[0].text).toMatch(/Photo 1: the whole bike/);
    expect(content[0].text).toMatch(/Photo 2: a close-up/);
  });

  it("describes the enlarged crops between the whole bike and the close-ups", () => {
    const messages = buildIdentifyMessages({
      wholeBike: jpeg(1),
      details: [jpeg(2), jpeg(3), jpeg(4), jpeg(5)],
      closeUps: [jpeg(6)],
    });
    const text = JSON.stringify(messages[1]?.content);
    expect(text).toMatch(/Photo 2: photo 1 enlarged, top left/);
    expect(text).toMatch(/Photo 5: photo 1 enlarged, bottom right/);
    expect(text).toMatch(/Photo 6: a close-up/);
  });

  it("rejects more than 6 close-ups", () => {
    const closeUps = Array.from({ length: 7 }, (_, i) => jpeg(i));
    expect(() => buildIdentifyMessages({ wholeBike: jpeg(0), closeUps })).toThrow();
  });

  it("rejects an empty image", () => {
    expect(() =>
      buildIdentifyMessages({ wholeBike: { data: new Uint8Array(), mimeType: "image/jpeg" } }),
    ).toThrow();
  });
});

describe("parseIdentifyAnswer", () => {
  it("parses valid JSON", () => {
    const outcome = parseIdentifyAnswer(validAnswer);
    expect(outcome.ok && outcome.value[0]?.modelCode).toBe("FC-R8100");
  });

  it("tolerates Markdown code fences", () => {
    expect(parseIdentifyAnswer("```json\n" + validAnswer + "\n```").ok).toBe(true);
  });

  it("reports empty, non-JSON and schema-invalid answers", () => {
    expect(parseIdentifyAnswer(null)).toEqual({ ok: false, error: "The answer was empty." });
    expect(parseIdentifyAnswer("I see a bike")).toEqual({
      ok: false,
      error: "The answer was not valid JSON.",
    });
    const bad = parseIdentifyAnswer(JSON.stringify({ identifications: [{ slot: "frame" }] }));
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error).toMatch(/slot/);
  });
});

describe("identifyComponents", () => {
  it("returns identifications, latency and usage on a valid first answer", async () => {
    const { client, create } = mockClient(completion(validAnswer));
    const result = await identifyComponents(
      { wholeBike: jpeg(1) },
      { client, model: "my-vlm", now: fakeClock() },
    );
    expect(result).toMatchObject({
      ok: true,
      model: "my-vlm",
      attempts: 1,
      latencyMs: 500,
      usage: { promptTokens: 1000, completionTokens: 100, totalTokens: 1100 },
    });
    expect(result.identifications[0]?.slot).toBe("crankset");
    expect(create).toHaveBeenCalledTimes(1);
    const body = create.mock.calls[0]?.[0];
    expect(body?.model).toBe("my-vlm");
    expect(body?.response_format).toEqual({ type: "json_object" });
    expect(body?.temperature).toBe(0);
  });

  it("retries once with the validation error, then succeeds", async () => {
    const { client, create } = mockClient(completion("not json"), completion(validAnswer));
    const result = await identifyComponents({ wholeBike: jpeg(1) }, { client, model: "m" });
    expect(result.ok).toBe(true);
    expect(result.attempts).toBe(2);
    expect(result.usage.totalTokens).toBe(2200);
    const retryMessages = create.mock.calls[1]?.[0].messages ?? [];
    expect(retryMessages).toHaveLength(4);
    expect(retryMessages[2]).toEqual({ role: "assistant", content: "not json" });
    expect(retryMessages[3]?.content).toMatch(/not valid JSON/);
  });

  it("returns a failure (no throw) after two invalid answers", async () => {
    const { client, create } = mockClient(
      completion("nope"),
      completion(JSON.stringify({ identifications: [{ slot: "frame" }] })),
    );
    const result = await identifyComponents({ wholeBike: jpeg(1) }, { client, model: "m" });
    expect(result.ok).toBe(false);
    expect(result.identifications).toEqual([]);
    expect(result.attempts).toBe(2);
    if (!result.ok) expect(result.error).toMatch(/slot/);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("treats a refusal as invalid output", async () => {
    const refusal = completion(null);
    const choice = refusal.choices[0];
    if (choice) choice.message.refusal = "I can't help with that.";
    const { client } = mockClient(refusal, refusal);
    const result = await identifyComponents({ wholeBike: jpeg(1) }, { client, model: "m" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/refused/);
  });

  it("counts missing usage as zero", async () => {
    const answer = completion(validAnswer);
    delete answer.usage;
    const { client } = mockClient(answer);
    const result = await identifyComponents({ wholeBike: jpeg(1) }, { client, model: "m" });
    expect(result.usage).toEqual({ promptTokens: 0, completionTokens: 0, totalTokens: 0 });
  });

  it("lets API errors propagate", async () => {
    const create = vi.fn().mockRejectedValue(new Error("401 Unauthorized"));
    const client: ChatCompletionsClient = { chat: { completions: { create } } };
    await expect(
      identifyComponents({ wholeBike: jpeg(1) }, { client, model: "m" }),
    ).rejects.toThrow("401");
  });
});
