import { ChatRequestSchema, ValidatedActionSchema, type ChatRequest } from "@model-gateway-chat/shared";
import type { ValidationResult } from "../types/result";

const riskyActionTypes = new Set(["send_email", "delete_record"]);

export function validateChatRequestBody(body: unknown): ValidationResult<ChatRequest> {
  const requestResult = ChatRequestSchema.safeParse(body);
  if (!requestResult.success) {
    return {
      ok: false,
      status: 400,
      error: {
        code: "INVALID_CHAT_REQUEST",
        message: "Chat request is invalid.",
        details: requestResult.error.flatten()
      }
    };
  }

  const actionCandidate = typeof body === "object" && body !== null && "action" in body ? body.action : undefined;
  if (actionCandidate !== undefined) {
    const actionResult = ValidatedActionSchema.safeParse(actionCandidate);
    if (!actionResult.success) {
      return {
        ok: false,
        status: 400,
        error: {
          code: "INVALID_ACTION",
          message: "Requested action is not allowed.",
          details: actionResult.error.flatten()
        }
      };
    }

    if (riskyActionTypes.has(actionResult.data.type) && !actionResult.data.requiresConfirmation) {
      return {
        ok: false,
        status: 400,
        error: {
          code: "ACTION_CONFIRMATION_REQUIRED",
          message: "This action requires explicit confirmation before it can run."
        }
      };
    }
  }

  return { ok: true, data: requestResult.data };
}
