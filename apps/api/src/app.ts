import { Hono } from "hono";
import { cors } from "hono/cors";
import { MemoryStore } from "./persistence/memoryStore";
import { getLlmProvider } from "./providers";
import type { LlmProvider } from "./providers/types";
import { createAuditRoute } from "./routes/audit";
import { createChatRoute } from "./routes/chat";
import { createConversationsRoute } from "./routes/conversations";
import { healthRoute } from "./routes/health";

export type CreateAppOptions = {
  store?: MemoryStore;
  providerFactory?: () => LlmProvider;
};

export function createApp(options: CreateAppOptions = {}) {
  const store = options.store ?? new MemoryStore();
  const providerFactory = options.providerFactory ?? getLlmProvider;
  const app = new Hono();

  app.use(
    "*",
    cors({
      origin: process.env.WEB_ORIGIN ?? "http://localhost:5173",
      allowMethods: ["GET", "POST", "OPTIONS"],
      allowHeaders: ["content-type"],
      exposeHeaders: ["content-type"]
    })
  );

  app.route("/", healthRoute);
  app.route("/", createChatRoute({ store, providerFactory }));
  app.route("/", createAuditRoute(store));
  app.route("/", createConversationsRoute(store));

  return app;
}
