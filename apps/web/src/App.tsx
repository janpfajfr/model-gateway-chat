import { FormEvent, useMemo, useRef, useState } from "react";
import type { ChatMessage } from "@model-gateway-chat/shared";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787";

function createMessage(role: ChatMessage["role"], content: string): ChatMessage {
  return {
    id: crypto.randomUUID(),
    role,
    content
  };
}

export function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const conversationIdRef = useRef<string>(crypto.randomUUID());

  const canSend = useMemo(() => input.trim().length > 0 && !isStreaming, [input, isStreaming]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = input.trim();
    if (!content || isStreaming) {
      return;
    }

    const userMessage = createMessage("user", content);
    const assistantMessage = createMessage("assistant", "");
    const nextMessages = [...messages, userMessage];
    setMessages([...nextMessages, assistantMessage]);
    setInput("");
    setError(null);
    setIsStreaming(true);

    try {
      const response = await fetch(`${apiBaseUrl}/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          conversationId: conversationIdRef.current,
          messages: nextMessages
        })
      });

      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error?.message ?? "The assistant could not respond.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        assistantContent += decoder.decode(value, { stream: true });
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantMessage.id ? { ...message, content: assistantContent } : message
          )
        );
      }

      assistantContent += decoder.decode();
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantMessage.id
            ? { ...message, content: assistantContent || "No response content was returned." }
            : message
        )
      );
    } catch (caughtError) {
      setMessages((current) => current.filter((message) => message.id !== assistantMessage.id));
      setError(caughtError instanceof Error ? caughtError.message : "The assistant could not respond.");
    } finally {
      setIsStreaming(false);
    }
  }

  function clearChat() {
    setMessages([]);
    setError(null);
    setInput("");
    conversationIdRef.current = crypto.randomUUID();
  }

  return (
    <main className="shell">
      <section className="workspace" aria-label="Chat workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Backend-owned model gateway</p>
            <h1>model-gateway-chat</h1>
          </div>
          <button className="secondary" type="button" onClick={clearChat} disabled={isStreaming && messages.length === 0}>
            Clear chat
          </button>
        </header>

        <div className="messages" aria-live="polite">
          {messages.length === 0 ? (
            <div className="empty">
              <h2>Start a validated chat</h2>
              <p>Messages stream through the Hono API, where validation, provider selection, and audit logging happen.</p>
            </div>
          ) : (
            messages.map((message) => (
              <article className={`bubble ${message.role}`} key={message.id}>
                <span>{message.role === "user" ? "You" : "Assistant"}</span>
                <p>{message.content || (isStreaming && message.role === "assistant" ? "Streaming..." : "")}</p>
              </article>
            ))
          )}
        </div>

        {error ? <div className="error">Error: {error}</div> : null}

        <form className="composer" onSubmit={sendMessage}>
          <label htmlFor="message">Message</label>
          <textarea
            id="message"
            rows={3}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask something the gateway can validate and stream..."
            disabled={isStreaming}
          />
          <button type="submit" disabled={!canSend}>
            {isStreaming ? "Streaming" : "Send"}
          </button>
        </form>
      </section>
    </main>
  );
}
