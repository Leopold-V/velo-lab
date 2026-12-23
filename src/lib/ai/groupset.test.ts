import type { ChatCompletion } from "openai/resources/chat/completions";
import { describe, expect, it, vi } from "vitest";
import { identifyGroupsetBrand } from "./groupset";
import type { ChatCompletionsClient } from "./identify";

const image = { data: new Uint8Array([1]), mimeType: "image/jpeg" as const };
const sram = JSON.stringify({
  frontDerailleurVisible: true,
  frontDerailleurBattery: true,
  crankArms: null,
  groupset: "SRAM",
  confidence: "high",
});

function clientAnswering(...answers: (string | Error)[]) {
  const create = vi.fn<ChatCompletionsClient["chat"]["completions"]["create"]>();
  for (const answer of answers) {
    if (answer instanceof Error) create.mockRejectedValueOnce(answer);
    else {
      create.mockResolvedValueOnce({
        choices: [{ message: { content: answer } }],
      } as unknown as ChatCompletion);
    }
  }
  return { client: { chat: { completions: { create } } }, create };
}

describe("identifyGroupsetBrand", () => {
  it("asks twice with the brands in both orders and returns the shared answer", async () => {
    const { client, create } = clientAnswering(sram, sram);
    expect(await identifyGroupsetBrand(client, "m", image)).toBe("SRAM");
    const prompts = create.mock.calls.map(([body]) => JSON.stringify(body.messages));
    expect(prompts[0]).toContain("SRAM or Shimano?");
    expect(prompts[1]).toContain("Shimano or SRAM?");
  });

  it("returns null, without throwing, when a call fails or the answer is not usable", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const failed = clientAnswering(sram, new Error("network"));
    expect(await identifyGroupsetBrand(failed.client, "m", image)).toBeNull();
    const broken = clientAnswering(sram, "not json");
    expect(await identifyGroupsetBrand(broken.client, "m", image)).toBeNull();
    warn.mockRestore();
  });
});
