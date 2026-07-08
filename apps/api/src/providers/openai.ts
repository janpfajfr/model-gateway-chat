import { openai } from "@ai-sdk/openai";
import { streamText, type ModelMessage } from "ai";
import type { ChatMessage } from "@model-gateway-chat/shared";
import type { LlmProvider, StreamChatInput } from "./types";

function toModelMessages(messages: ChatMessage[]): ModelMessage[] {
  return messages.map((message) => ({
    role: message.role,
    content: message.content
  }));
}

export class OpenAiProvider implements LlmProvider {
  constructor(private readonly apiKey = process.env.OPENAI_API_KEY) {}

  async streamChat(input: StreamChatInput): Promise<Response> {
    if (!this.apiKey) {
      throw new Error("OpenAI provider is not configured");
    }

    const result = streamText({
      model: openai(input.model ?? process.env.LLM_MODEL ?? "gpt-4.1-mini"),
      messages: toModelMessages(input.messages),
      temperature: input.temperature ?? 0.3
    });

    return result.toTextStreamResponse();
  }
}
