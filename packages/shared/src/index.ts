import { z } from "zod";

export const MAX_CHAT_MESSAGES = 30;
export const MAX_MESSAGE_LENGTH = 4_000;
export const MAX_ASSISTANT_OUTPUT_LENGTH = 16_000;

export const ChatRoleSchema = z.enum(["user", "assistant", "system"]);
export type ChatRole = z.infer<typeof ChatRoleSchema>;

export const ChatMessageSchema = z.object({
  id: z.string().min(1).max(128),
  role: ChatRoleSchema,
  content: z.string().min(1).max(MAX_MESSAGE_LENGTH)
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

export const ChatRequestSchema = z.object({
  conversationId: z.string().min(1).max(128).optional(),
  messages: z.array(ChatMessageSchema).min(1).max(MAX_CHAT_MESSAGES),
  model: z.string().min(1).max(128).optional(),
  temperature: z.number().min(0).max(2).optional()
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export const ChatResponseSchema = z.object({
  conversationId: z.string(),
  message: ChatMessageSchema
});
export type ChatResponse = z.infer<typeof ChatResponseSchema>;

export const ValidatedActionSchema = z.object({
  type: z.enum(["create_note", "send_email", "delete_record"]),
  payload: z.record(z.string(), z.unknown()).default({}),
  requiresConfirmation: z.boolean().default(true)
});
export type ValidatedAction = z.infer<typeof ValidatedActionSchema>;

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional()
  })
});
export type ApiError = z.infer<typeof ApiErrorSchema>;
