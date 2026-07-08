import { Hono } from "hono";
import type { ChatMessage } from "@model-gateway-chat/shared";
import { assertAuthenticated } from "../auth/placeholder";
import { MemoryStore } from "../persistence/memoryStore";
import { buildModelMessages } from "../prompt/buildMessages";
import type { LlmProvider } from "../providers/types";
import { assertWithinRateLimit } from "../rate-limit/placeholder";
import { validateChatRequestBody } from "../validation/chat";
import { validateAssistantTextOutput } from "../validation/output";

type ChatRouteOptions = {
  store: MemoryStore;
  providerFactory: () => LlmProvider;
};

function createStreamWithCompletionAudit(input: {
  response: Response;
  store: MemoryStore;
  conversationId: string;
}): Response {
  const { response, store, conversationId } = input;
  if (!response.body) {
    store.addAuditEvent({
      type: "response_failed",
      conversationId,
      metadata: { reason: "missing_response_body" }
    });
    return new Response("The model response could not be streamed.", { status: 502 });
  }

  const decoder = new TextDecoder();
  const chunks: string[] = [];

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = response.body!.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }
          chunks.push(decoder.decode(value, { stream: true }));
          controller.enqueue(value);
        }

        chunks.push(decoder.decode());
        const assistantOutput = chunks.join("");
        const validation = validateAssistantTextOutput(assistantOutput);
        if (!validation.ok) {
          store.addAuditEvent({
            type: "response_failed",
            conversationId,
            metadata: { reason: validation.error.code }
          });
        } else {
          const assistantMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: assistantOutput
          };
          store.appendMessage(conversationId, assistantMessage);
          store.addAuditEvent({
            type: "response_completed",
            conversationId,
            metadata: { outputLength: assistantOutput.length }
          });
        }

        controller.close();
      } catch (error) {
        store.addAuditEvent({
          type: "response_failed",
          conversationId,
          metadata: { reason: error instanceof Error ? error.name : "unknown_error" }
        });
        controller.error(error);
      }
    }
  });

  return new Response(stream, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") ?? "text/plain; charset=utf-8",
      "cache-control": "no-cache"
    }
  });
}

export function createChatRoute(options: ChatRouteOptions): Hono {
  const route = new Hono();

  route.post("/chat", async (context) => {
    const conversationId = crypto.randomUUID();
    options.store.addAuditEvent({
      type: "request_received",
      conversationId,
      metadata: { path: "/chat" }
    });

    try {
      await assertAuthenticated(context);
      await assertWithinRateLimit(context);

      const body = await context.req.json().catch(() => null);
      const validation = validateChatRequestBody(body);
      if (!validation.ok) {
        options.store.addAuditEvent({
          type: "validation_failed",
          conversationId,
          metadata: { code: validation.error.code }
        });
        return context.json({ error: validation.error }, validation.status);
      }

      const request = validation.data;
      const activeConversationId = request.conversationId ?? conversationId;
      options.store.addAuditEvent({ type: "validation_passed", conversationId: activeConversationId });
      options.store.upsertConversation(activeConversationId, request.messages);

      const provider = options.providerFactory();
      const model = request.model ?? process.env.LLM_MODEL ?? "gpt-4.1-mini";
      options.store.addAuditEvent({
        type: "provider_selected",
        conversationId: activeConversationId,
        metadata: { provider: process.env.LLM_PROVIDER ?? "openai" }
      });
      options.store.addAuditEvent({
        type: "model_selected",
        conversationId: activeConversationId,
        metadata: { model }
      });

      const modelMessages = buildModelMessages(request.messages);
      const providerResponse = await provider.streamChat({
        messages: modelMessages,
        model,
        temperature: request.temperature
      });

      options.store.addAuditEvent({ type: "response_started", conversationId: activeConversationId });
      return createStreamWithCompletionAudit({
        response: providerResponse,
        store: options.store,
        conversationId: activeConversationId
      });
    } catch (error) {
      options.store.addAuditEvent({
        type: "response_failed",
        conversationId,
        metadata: { reason: error instanceof Error ? error.name : "unknown_error" }
      });
      console.error("Safe chat error", {
        name: error instanceof Error ? error.name : "unknown",
        message: error instanceof Error ? error.message : "unknown"
      });
      return context.json(
        {
          error: {
            code: "CHAT_FAILED",
            message: "The assistant could not respond right now. Please try again."
          }
        },
        502
      );
    }
  });

  return route;
}
