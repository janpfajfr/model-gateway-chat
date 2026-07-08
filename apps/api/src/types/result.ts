export type ValidationResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      status: 400;
      error: {
        code: string;
        message: string;
        details?: unknown;
      };
    };
