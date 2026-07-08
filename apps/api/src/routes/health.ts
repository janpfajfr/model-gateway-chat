import { Hono } from "hono";

export const healthRoute = new Hono().get("/health", (context) => {
  return context.json({
    ok: true,
    service: "model-gateway-chat-api",
    timestamp: new Date().toISOString()
  });
});
