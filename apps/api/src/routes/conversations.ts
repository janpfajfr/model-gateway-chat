import { Hono } from "hono";
import type { MemoryStore } from "../persistence/memoryStore";

export function createConversationsRoute(store: MemoryStore): Hono {
  return new Hono().get("/conversations/:id", (context) => {
    const conversation = store.getConversation(context.req.param("id"));

    if (!conversation) {
      return context.json(
        {
          error: {
            code: "CONVERSATION_NOT_FOUND",
            message: "Conversation was not found."
          }
        },
        404
      );
    }

    return context.json({ conversation });
  });
}
