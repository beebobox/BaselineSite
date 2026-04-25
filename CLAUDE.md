# CLAUDE.md

Instructions for Claude Code when working in this repo. Every line is meant to change behavior — if a line wouldn't, delete it.

## What this project is

Future sites are built by forking this template, not by adding features to it. If a request would extend the template itself, pause and confirm — most asks belong in a downstream site.

## Stack (locked unless I say otherwise)

- Next.js (App Router)
- TypeScript, `strict: true`, no `any`, no implicit `any`
- pnpm; package manager pinned via `packageManager` in package.json
- Prisma + SQLite for local dev (the template stays SQLite-friendly; downstream sites swap providers)
- `ws` for the WebSocket layer; same Node process as Next.js via a custom server
- `zod` for every external boundary (HTTP, WS, env)
- NextAuth (locked Session 2; clean seam at `src/server/auth.ts` for downstream swap to Lucia)
- Vitest for unit, Playwright for end-to-end
- Tailwind for styling

## Conventions

- Components: named exports only. No default exports for components or modules — except where the framework requires them (Next App Router files: `page.tsx`, `layout.tsx`, `error.tsx`, `loading.tsx`, `not-found.tsx`, `middleware.ts`).
- Server boundaries: every HTTP handler and every WS message handler validates input with `zod` before doing anything else.
- IDs: UUIDv7 (RFC 9562) for envelope `id` — time-sortable and drop-in for UUID columns.
- Error returns: typed `{ code, message, retryable? }` shape. Never throw across the protocol boundary — convert to an `error` envelope.
- File layout (target): `src/protocol/` (envelope + catalog + zod), `src/runtime/` (executor, store, socket hook), `src/server/` (ws server, auth, handlers), `src/app/` (Next routes), `src/db/` (prisma client + repos).
- Tests: any non-test, non-type, non-barrel file in `src/protocol/` and `src/runtime/` requires a sibling `.test.ts` (excludes `*.test.ts`, `*.types.ts`, `index.ts`). Server handlers require an integration test that round-trips an envelope.

## Working with me

- **Plan first** for anything that touches more than ~3 files. Use plan mode and stop for my approval before editing.
- **Read SPEC.md first** every session. If a request conflicts with SPEC.md, point out the conflict and ask before changing either side.
- **No silent scope creep.** If a task implies changing the protocol, pause and ask — protocol changes are spec-level decisions, not implementation details.
- **Cite the file** when proposing edits. "In `src/protocol/commands.ts:42`, change…" beats "in commands.ts."
- **Don't double-check by asking.** If a deterministic check exists (typecheck, test, schema), run it. Don't ask me to confirm what a tool can verify.
- **Stay in TypeScript-strict mindset.** If you reach for `any` or a non-null assertion, that's a signal the design is wrong — surface the design question instead.
- **Confirm vague referents before acting.** When a request points at "the plan" / "the critique" / "the changes" / "your answer", name back the exact artifact (file path, message, or commit) you'll act on and wait — don't infer. If the named thing is empty or doesn't exist (nothing to stage, no agreement on record), say so plainly instead of fabricating work.

## Out of scope for the template

- Multi-tenancy
- Mobile native clients
- Anything that requires Redis or another external service to run locally
- Component-descriptor rendering (i.e. server sending a component tree to render). The `ui.render` command is reserved but unimplemented in v1.
