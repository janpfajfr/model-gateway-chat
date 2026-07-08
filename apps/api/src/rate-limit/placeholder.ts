import type { Context } from "hono";

export async function assertWithinRateLimit(_context: Context): Promise<void> {
  // TODO: Replace with token bucket or provider-aware quota enforcement.
}
