import type { ChatMessage } from "@model-gateway-chat/shared";

export type AuditEventType =
  | "request_received"
  | "validation_passed"
  | "validation_failed"
  | "provider_selected"
  | "model_selected"
  | "response_started"
  | "response_completed"
  | "response_failed";

export type AuditEvent = {
  id: string;
  type: AuditEventType;
  conversationId?: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
};

export type Conversation = {
  id: string;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
};

export class MemoryStore {
  private readonly conversations = new Map<string, Conversation>();
  private readonly auditEvents: AuditEvent[] = [];

  addAuditEvent(event: Omit<AuditEvent, "id" | "createdAt">): AuditEvent {
    const auditEvent: AuditEvent = {
      ...event,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    };
    this.auditEvents.push(auditEvent);
    return auditEvent;
  }

  listAuditEvents(): AuditEvent[] {
    return [...this.auditEvents].slice(-200);
  }

  upsertConversation(conversationId: string, messages: ChatMessage[]): Conversation {
    const now = new Date().toISOString();
    const existing = this.conversations.get(conversationId);
    const conversation: Conversation = {
      id: conversationId,
      messages,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    };
    this.conversations.set(conversationId, conversation);
    return conversation;
  }

  appendMessage(conversationId: string, message: ChatMessage): Conversation {
    const existing = this.conversations.get(conversationId);
    return this.upsertConversation(conversationId, [...(existing?.messages ?? []), message]);
  }

  getConversation(conversationId: string): Conversation | undefined {
    return this.conversations.get(conversationId);
  }
}

// TODO: Replace MemoryStore with PostgreSQL-backed repositories and durable audit tables.
