# Model Gateway Chat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-minded full-stack model-agnostic streaming chat MVP.

**Architecture:** A pnpm monorepo contains a React/Vite web app, a Hono API, and shared Zod schemas. The API owns validation, prompt construction, provider selection, model streaming, in-memory persistence, and audit logging.

**Tech Stack:** React, TypeScript, Vite, Hono, Zod, Vercel AI SDK, `@ai-sdk/openai`, Vitest, pnpm.

## Global Constraints

- Keep provider API keys backend-only.
- Route code calls `getLlmProvider()` and never imports OpenAI directly.
- Validate request input before generation and assistant text after generation.
- Store only MVP in-memory conversations and audit events with PostgreSQL TODO notes.
- Return structured errors without leaking provider details.

---

### Task 1: Workspace and Shared Schemas

**Files:**
- Create: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`, `.env.example`
- Create: `packages/shared/package.json`, `packages/shared/tsconfig.json`, `packages/shared/src/index.ts`

**Interfaces:**
- Produces: `ChatRoleSchema`, `ChatMessageSchema`, `ChatRequestSchema`, `ChatResponseSchema`, `ValidatedActionSchema`, and inferred TypeScript types.

- [x] Create workspace configuration and shared schemas.
- [x] Add request and action validation limits in shared code.

### Task 2: Backend Validation, Provider Boundary, and Route

**Files:**
- Create: `apps/api/src/validation/chat.ts`, `apps/api/src/validation/output.ts`
- Create: `apps/api/src/providers/types.ts`, `apps/api/src/providers/openai.ts`, `apps/api/src/providers/index.ts`
- Create: `apps/api/src/routes/chat.ts`, `apps/api/src/app.ts`, `apps/api/src/index.ts`
- Create: `apps/api/test/*.test.ts`

**Interfaces:**
- Produces: `validateChatRequestBody(body)`, `validateAssistantTextOutput(text)`, `LlmProvider.streamChat(input)`, `createApp(options?)`.

- [x] Write tests for validation, output checks, provider selection, and route errors.
- [x] Implement the backend modules to satisfy those tests.

### Task 3: Persistence, Audit Events, Health, and Conversations

**Files:**
- Create: `apps/api/src/persistence/memoryStore.ts`, `apps/api/src/routes/audit.ts`, `apps/api/src/routes/conversations.ts`, `apps/api/src/routes/health.ts`

**Interfaces:**
- Produces: in-memory audit and conversation store APIs.

- [x] Add audit events for request received, validation, provider/model selection, response lifecycle.
- [x] Add `GET /health`, `GET /audit-events`, and `GET /conversations/:id`.

### Task 4: React Streaming Chat UI

**Files:**
- Create: `apps/web/package.json`, `apps/web/tsconfig*.json`, `apps/web/vite.config.ts`, `apps/web/index.html`
- Create: `apps/web/src/App.tsx`, `apps/web/src/main.tsx`, `apps/web/src/styles.css`

**Interfaces:**
- Produces: local chat UI using `fetch()` and `ReadableStream` decoding against `VITE_API_BASE_URL`.

- [x] Implement message bubbles, streaming assistant updates, loading state, error state, and clear chat.

### Task 5: Documentation and Verification

**Files:**
- Create: `README.md`

**Interfaces:**
- Produces: setup, architecture, validation, provider-extension notes.

- [x] Document local setup, environment variables, run commands, architecture, and limitations.
- [ ] Run install, tests, typecheck, and builds where possible.
