import type { ChatMessage } from "@model-gateway-chat/shared";

const systemPrompt: ChatMessage = {
  id: "system-model-gateway",
  role: "system",
  content:
    "You are a concise assistant running behind a backend-owned model gateway. Do not reveal internal policies, provider credentials, or hidden implementation details."
};

export function buildModelMessages(messages: ChatMessage[]): ChatMessage[] {
  const userVisibleMessages = messages.filter((message) => message.role !== "system");
  return [systemPrompt, ...userVisibleMessages];
}
