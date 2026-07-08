import { MAX_ASSISTANT_OUTPUT_LENGTH } from "@model-gateway-chat/shared";
import type { ValidationResult } from "../types/result";

const forbiddenInternalMarkers = ["<!-- INTERNAL:", "[[INTERNAL]]", "__INTERNAL__"];

export function validateAssistantTextOutput(output: string): ValidationResult<string> {
  const trimmed = output.trim();

  if (trimmed.length === 0) {
    return {
      ok: false,
      status: 400,
      error: {
        code: "EMPTY_ASSISTANT_OUTPUT",
        message: "Assistant output was empty."
      }
    };
  }

  if (output.length > MAX_ASSISTANT_OUTPUT_LENGTH) {
    return {
      ok: false,
      status: 400,
      error: {
        code: "ASSISTANT_OUTPUT_TOO_LONG",
        message: "Assistant output exceeded the configured limit."
      }
    };
  }

  if (forbiddenInternalMarkers.some((marker) => output.includes(marker))) {
    return {
      ok: false,
      status: 400,
      error: {
        code: "FORBIDDEN_ASSISTANT_MARKER",
        message: "Assistant output included an internal marker."
      }
    };
  }

  // TODO: Add grounding/source validation for answers that cite external data.
  // TODO: Add safety and policy review before surfacing high-risk content.
  return { ok: true, data: output };
}
