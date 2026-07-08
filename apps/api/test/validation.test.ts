import { describe, expect, it } from "vitest";
import { MAX_ASSISTANT_OUTPUT_LENGTH, MAX_CHAT_MESSAGES } from "@model-gateway-chat/shared";
import { validateChatRequestBody } from "../src/validation/chat";
import { validateAssistantTextOutput } from "../src/validation/output";

const message = (content = "Hello") => ({
  id: crypto.randomUUID(),
  role: "user" as const,
  content
});

describe("validateChatRequestBody", () => {
  it("accepts a valid chat request", () => {
    const result = validateChatRequestBody({ messages: [message()] });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.messages).toHaveLength(1);
    }
  });

  it("rejects requests with too many messages", () => {
    const result = validateChatRequestBody({
      messages: Array.from({ length: MAX_CHAT_MESSAGES + 1 }, () => message())
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(400);
      expect(result.error.code).toBe("INVALID_CHAT_REQUEST");
    }
  });

  it("rejects unsupported action requests before side effects", () => {
    const result = validateChatRequestBody({
      messages: [message()],
      action: { type: "wire_money", payload: {}, requiresConfirmation: false }
    });

    expect(result.ok).toBe(false);
  });
});

describe("validateAssistantTextOutput", () => {
  it("rejects empty assistant output", () => {
    const result = validateAssistantTextOutput("   ");

    expect(result.ok).toBe(false);
  });

  it("rejects forbidden internal markers", () => {
    const result = validateAssistantTextOutput("Visible text <!-- INTERNAL: chain -->");

    expect(result.ok).toBe(false);
  });

  it("rejects oversized assistant output", () => {
    const result = validateAssistantTextOutput("x".repeat(MAX_ASSISTANT_OUTPUT_LENGTH + 1));

    expect(result.ok).toBe(false);
  });
});
