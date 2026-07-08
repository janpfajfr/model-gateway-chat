import { afterEach, describe, expect, it } from "vitest";
import { getLlmProvider } from "../src/providers";
import { OpenAiProvider } from "../src/providers/openai";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe("getLlmProvider", () => {
  it("selects OpenAI from environment", () => {
    process.env.LLM_PROVIDER = "openai";
    process.env.OPENAI_API_KEY = "test-key";

    const provider = getLlmProvider();

    expect(provider).toBeInstanceOf(OpenAiProvider);
  });

  it("throws a safe configuration error for unsupported providers", () => {
    process.env.LLM_PROVIDER = "unknown";

    expect(() => getLlmProvider()).toThrow("Unsupported LLM provider");
  });
});
