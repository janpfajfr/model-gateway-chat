import type { ChatMessage } from "@model-gateway-chat/shared";

export type StreamChatInput = {
  messages: ChatMessage[];
  model?: string;
  temperature?: number;
};

export interface LlmProvider {
  streamChat(input: StreamChatInput): Promise<Response>;
}
