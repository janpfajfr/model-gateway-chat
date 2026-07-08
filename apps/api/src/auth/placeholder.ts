import type { Context } from "hono";

export async function assertAuthenticated(_context: Context): Promise<void> {
  // TODO: Replace with real auth middleware before exposing this outside trusted local use.
}
