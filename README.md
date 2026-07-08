# model-gateway-chat

A production-minded MVP for model-agnostic chat. The browser talks only to a Hono API; the backend owns request validation, prompt construction, provider selection, model calls, output validation placeholders, persistence, and audit logging.

## Architecture

```text
React + Vite web
  -> POST /chat
Hono API
  -> auth placeholder
  -> rate-limit placeholder
  -> Zod request validation
  -> backend system prompt/context builder
  -> LlmProvider abstraction
  -> OpenAiProvider via Vercel AI SDK
  -> streamed text response
  -> assistant output validation
  -> in-memory conversation + audit events
```

## Workspace

```text
apps/web          React + TypeScript + Vite chat UI
apps/api          Node.js + TypeScript + Hono API
packages/shared   Shared Zod schemas and inferred types
```

## Setup

```bash
pnpm install
cp .env.example .env
```

Fill in `.env`:

```bash
LLM_PROVIDER=openai
LLM_MODEL=gpt-4.1-mini
OPENAI_API_KEY=your_key_here
API_PORT=8787
WEB_ORIGIN=http://localhost:5173
VITE_API_BASE_URL=http://localhost:8787
```

Run both apps:

```bash
pnpm dev
```

Or run them separately:

```bash
pnpm dev:api
pnpm dev:web
```

Open `http://localhost:5173`.

## API

- `POST /chat` streams a plain text assistant response.
- `GET /health` returns service status.
- `GET /audit-events` returns recent in-memory audit events.
- `GET /conversations/:id` returns an in-memory conversation.

Invalid requests return structured errors:

```json
{
  "error": {
    "code": "INVALID_CHAT_REQUEST",
    "message": "Chat request is invalid."
  }
}
```

## Validation Layers

Before model calls:

- Zod validates `ChatRequest` and `ChatMessage`.
- Message count and message length limits live in `packages/shared`.
- Role validation is enforced by `ChatRoleSchema`.
- Auth and rate-limit placeholders are called by the route.
- Action validation rejects unknown actions and requires confirmation for risky actions.

During generation:

- The route builds backend-owned model messages with a system prompt.
- The route calls `getLlmProvider()` instead of importing provider SDKs directly.
- `OpenAiProvider` uses Vercel AI SDK and `@ai-sdk/openai`.

After generation:

- The streamed response is forwarded to the browser while the backend accumulates text.
- `validateAssistantTextOutput()` checks empty output, max length, and forbidden internal markers.
- TODO comments mark future grounding/source and policy validation.

Before side effects:

- The MVP validates action shape only.
- No real side effects are implemented.

## Provider Abstraction

The API route depends on:

```ts
export interface LlmProvider {
  streamChat(input: {
    messages: ChatMessage[];
    model?: string;
    temperature?: number;
  }): Promise<Response>;
}
```

To add another provider:

1. Create `apps/api/src/providers/<provider>.ts`.
2. Implement `LlmProvider`.
3. Add a branch in `getLlmProvider()`.
4. Set `LLM_PROVIDER=<provider>` and any provider-specific secrets in `.env`.

## Dependency Ledger

This repo uses `@vouchjs/vouch` to record dependency decisions.

```bash
pnpm exec vouch adopt
pnpm vouch:check
```

All dependency versions are pinned exactly in `package.json` files.

## Quality Commands

```bash
pnpm test
pnpm typecheck
pnpm build
pnpm vouch:check
```

## MVP Limitations

- Persistence is in memory and resets on API restart.
- Audit logs intentionally avoid full request bodies and secrets.
- Auth and rate limiting are placeholders.
- Output validation is basic text validation, not a complete safety system.
- Streaming output can be audited after completion, but already-sent invalid text cannot be recalled in this MVP.
