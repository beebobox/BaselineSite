# PLAN.md — Build milestones

Drives the rest of the weekend. Each milestone has an exit criterion that must be verifiable without asking me. Maps to Sessions 3–8 of the weekend plan.

## M1 — Project skeleton (Session 3, ~2h)

**Scope.** Next.js App Router + TS strict + ESLint + Prettier + Tailwind. pnpm. Vitest + Playwright wired with one passing test apiece. Folder layout per CLAUDE.md §Conventions. Husky/lint-staged optional.

**Exit criterion.** `pnpm install && pnpm typecheck && pnpm lint && pnpm test && pnpm build` all pass on a fresh clone.

## M2 — Database + auth + security headers (Session 3, second half)

**Scope.** Prisma + SQLite. User and Session models. NextAuth with credentials + email-link providers (per SPEC §9). `middleware.ts` for auth gating. CSP/HSTS/etc. headers. `src/env.ts` for validated env. zod helpers. Rate-limit primitive in-memory.

**Exit criterion.** A signed-in user reaches `/app`; an unsigned-in request to `/app` redirects to `/login`. Security headers visible in `curl -I`. `pnpm typecheck` clean.

## M3 — Realtime spine (Session 4, ~1.5h)

**Scope.** Custom Next server hosting `ws`. Envelope types and zod schemas in `src/protocol/`. Hello handshake, heartbeat (server pings every 25s; 50s liveness), seq counters, replay buffer (last 200 envelopes / 60s **per connection**, keyed by `resumeToken`). Client `useSocket()` hook with backoff-with-jitter and `(resumeToken, lastSeq)` recovery via sessionStorage.

**Exit criterion.** (1) A dev-only HTTP route emits `notify.toast` to the current connection; the toast appears in the browser. (2) Disconnect for 30s → reconnect → no missed toasts (verify with a script that pokes during the gap). (3) Reconnect edge-cases: buffer-expired (>60s gap) clears local store; client `lastSeq` ahead of server's head replays from server's actual head; two tabs each get independent buffers. (4) `pnpm test src/protocol src/runtime` green with sibling `.test.ts` for every non-trivial file per CLAUDE.md §Conventions.

## M4 — First custom slash command (Session 4, end)

**Scope.** `.claude/commands/spec-sync.md` plan-only command that diffs SPEC.md against `src/protocol/*` and proposes a patch.

**Exit criterion.** Running `/spec-sync` against the current code returns "no drift." Manually break the spec, re-run, see the drift identified.

## M5 — Client command executor (Session 5, ~2h)

**Scope.** `src/protocol/commands.ts` discriminated union + per-command zod. `src/runtime/executor.ts` dispatch with handler map. Implement `ui.navigate`, `ui.patch`, `state.set`, `state.merge`, `notify.toast`, `notify.modal`, `auth.session`. Unit tests with fixture envelopes — happy path + one failure per command.

**Exit criterion.** `pnpm test src/runtime` green with ≥1 happy-path + ≥1 failure test per implemented command. `pnpm test src/protocol` green: every command/intent zod schema has a parse-success and parse-failure test.

## M6 — End-to-end feature: sign-in (Session 6, ~1.5h)

**Scope.** Sign-in form sends `intent.submit` with `{ formId: "signIn", fields }`. Server emits `ack` within 250ms (per SPEC §3), then on success in order: `auth.session` (event), `notify.toast`, `ui.navigate` to `/app`. Failure path: `ack`, then `form.result` with field errors only — no toast, since invalid creds want inline-only UX (handler-responsible per SPEC §11 Q5 resolution). Documented as the canonical "how to add a feature" recipe in `docs/adding-a-feature.md`.

**Exit criterion.** Playwright test: navigates to `/login`, submits valid creds, asserts toast and lands on `/app`. Bad creds path asserts inline errors.

## M7 — MCP introspection + a CRUD feature (Session 7, ~1.5h)

**Scope.** Wire Prisma MCP and a docs MCP into `.claude/mcp.json`. With both available, ask Claude to add a `Todo` model, a CRUD intent set (`intent.invoke({ action: "todo.create" })` etc.), matching `state.merge` commands so the UI updates live, and a minimal `/todos` page that subscribes via `intent.subscribe`.

**Exit criterion.** Sign-in → create todo → see it appear without page reload. Refresh → todo still there. Sign out → store cleared.

## M8 — `new-site` skill + retro (Session 8, ~1.5h)

**Scope.** `.claude/skills/new-site/SKILL.md` that stamps out a new site from this template (rename, regenerate secrets, fresh CLAUDE.md, fresh DB, commit). Exercise the skill once against a sibling directory to prove it. End with a retro pass: have Claude propose updates to `~/.claude/CLAUDE.md` based on what slowed us down this weekend.

**Exit criterion.** New sibling directory built by the skill runs `pnpm dev` cleanly. Personal CLAUDE.md proposal saved to `notes/retro.md`.

## Risks / things that could blow the schedule

- **Custom Next server + WS on one port** can be fiddly with newer Next versions. Have a fallback in mind: separate `ws` server on a sibling port behind a Next rewrite.
- **NextAuth's session shape** doesn't always cooperate with WS upgrade. Keep the auth seam at `src/server/auth.ts` clean so downstream forks can swap to Lucia without rewriting M3 — this is now a fork-time escape hatch, not a Session-6 contingency.
- **MCP tooling churn.** Have a stock-Claude fallback for M7 — if the Prisma MCP misbehaves, do the work without it and treat it as a "feel the difference" exercise rather than a blocker.
- **Custom server kills Turbopack and parts of HMR.** Every session post-M3 pays a dev-loop tax; budget for it.
- **CSP nonces in App Router are not a checklist item.** Wiring per-request nonces through middleware → CSP header → Next hydration scripts is multi-hour work, not the line-item M2 implies.
- **NextAuth cookie rotation can stale a live WS.** Upgrade validates the cookie once; if it rotates mid-connection, the WS session diverges silently. Plan a rotation handler that emits a fresh `auth.session` and rebuilds the connection.
- **In-memory rate limiter / seq counter / replay buffer break in multi-process forks.** Single Node process is a v1 assumption; downstream forks that scale horizontally will lose envelopes silently. Document the constraint at the seam.
- **Replay buffer off-by-one.** Server `seq` may increment before the socket actually flushes; if the flush fails mid-frame, client `lastSeq` and server buffer diverge by one. Add a write-then-increment ordering test in M3.
- **UUIDv7 in the browser has no stdlib.** Pick a lib with a working monotonic counter for same-millisecond collisions; verify in a unit test in M3.
- **`sessionStorage` for `resumeToken`/`lastSeq` doesn't survive session restore; `localStorage` causes cross-tab races.** M3 picks one; document the chosen failure mode in `docs/adding-a-feature.md`.
- **No protocol-version rollback story.** SPEC `v: 1` will become `v: 2` someday; downstream forks have no documented upgrade path. Add to M8 retro.
- **Debug logging leaks credentials.** Pino at debug logs intent payloads; one `DEBUG=true` in prod and sign-in passwords land in logs. Add a redact list to the logger config in M2.
- **No HTTP upload story.** Binary frames are out of scope; any file upload needs HTTP routes that aren't planned. Defer to the first downstream site that needs it, but flag now.
- **`/spec-sync` (M4) has no implementation strategy.** "Diff SPEC.md against `src/protocol/*` and propose a patch" handwaves the hard part. Plan: ship as a Claude-driven slash command that reads both and outputs unified-diff suggestions, not a real linter.
- **M7 in 1.5h is unrealistic.** Two MCPs + Prisma model + CRUD intents + state.merge + subscribe + Playwright proof. Cut scope or push slippage into M8 if it goes over.
- **M8 "runs `pnpm dev` cleanly" proves nothing.** A site can boot with a broken WS spine. Tighten exit criterion: sign-in flow works end-to-end in the new-stamped site.
- **No git push cadence.** If a milestone craters mid-edit and the repo isn't pushed, weekend's work is gone. Push after each milestone exit criterion clears.
