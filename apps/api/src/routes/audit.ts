import { Hono } from "hono";
import type { MemoryStore } from "../persistence/memoryStore";

export function createAuditRoute(store: MemoryStore): Hono {
  return new Hono().get("/audit-events", (context) => {
    return context.json({ events: store.listAuditEvents() });
  });
}
