import { OpenAiProvider } from "./openai";
import type { LlmProvider } from "./types";

export function getLlmProvider(): LlmProvider {
  const provider = process.env.LLM_PROVIDER ?? "openai";

  if (provider === "openai") {
    return new OpenAiProvider();
  }

  throw new Error(`Unsupported LLM provider: ${provider}`);
}

export { OpenAiProvider } from "./openai";
export type { LlmProvider } from "./types";
