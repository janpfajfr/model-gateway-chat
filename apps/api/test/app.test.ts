import { describe, expect, it } from "vitest";
import type { LlmProvider } from "../src/providers/types";
import { createApp } from "../src/app";

const validMessages = [
  {
    id: "m-1",
    role: "user" as const,
    content: "Say hello"
  }
];

class FakeProvider implements LlmProvider {
  async streamChat() {
    return new Response("hello from stream", {
      headers: { "content-type": "text/plain; charset=utf-8" }
    });
  }
}

describe("app", () => {
  it("returns health status", async () => {
    const app = createApp({ providerFactory: () => new FakeProvider() });

    const response = await app.request("/health");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ ok: true });
  });

  it("returns structured 400 errors for invalid chat requests", async () => {
    const app = createApp({ providerFactory: () => new FakeProvider() });

    const response = await app.request("/chat", {
      method: "POST",
      body: JSON.stringify({ messages: [] }),
      headers: { "content-type": "application/json" }
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: {
        code: "INVALID_CHAT_REQUEST"
      }
    });
  });

  it("streams provider output for valid chat requests", async () => {
    const app = createApp({ providerFactory: () => new FakeProvider() });

    const response = await app.request("/chat", {
      method: "POST",
      body: JSON.stringify({ messages: validMessages }),
      headers: { "content-type": "application/json" }
    });

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe("hello from stream");
  });

  it("exposes audit events without sensitive request bodies", async () => {
    const app = createApp({ providerFactory: () => new FakeProvider() });

    await app.request("/chat", {
      method: "POST",
      body: JSON.stringify({ messages: validMessages }),
      headers: { "content-type": "application/json" }
    });

    const response = await app.request("/audit-events");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.events.some((event: { type: string }) => event.type === "request_received")).toBe(true);
    expect(JSON.stringify(body)).not.toContain("test-key");
  });
});
