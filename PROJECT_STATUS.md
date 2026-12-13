# NexusFlow — Project Status

_Last updated: 2026-12-13 (Phase 2 code complete; live Supabase verification pending)_

## Progress checklist

- [x] **Phase 0 — Product planning** (architecture, screens, journeys, ERD, design system)
- [x] **Phase 1 — Foundation**
- [~] **Phase 2 — Authentication**: code done and tested; needs a Supabase project to verify end to end
- [ ] Phase 3 — Database, workspaces, RLS
- [ ] Phase 4 — Projects
- [ ] Phase 5 — Tasks
- [ ] Phase 6 — Kanban
- [ ] Phase 7 — Team management
- [ ] Phase 8 — Calendar & notifications
- [ ] Phase 9 — Reports & analytics (+ 9b advanced features)
- [ ] Phase 10 — Quality, deployment, README

## Stack (installed versions)

| Package | Version |
|---|---|
| next | 16.5.1 (App Router, Turbopack, **Cache Components + Partial Prefetching on**) |
| react / react-dom | 19.3.1 |
| tailwindcss | 4.3.3 (via `@tailwindcss/turbopack`, no PostCSS config) |
| shadcn | 4.24.1 — style `radix-nova`, base `radix-ui`, class merging via official `cn` package |
| lucide-react | 1.89 |
| @supabase/ssr / @supabase/supabase-js | 0.12.7 / 2.120 |
| zod / react-hook-form / @hookform/resolvers | 4.6 / 7.93 / 7.0 |
| vitest / @testing-library/react / jsdom | 5.1 / 16.3 / 31.2 |
| @playwright/test | 1.65 |
| @types/node | 24 (matches local Node 24.19; required by Vitest 5) |

## Phase 2 — what exists

**Routes**

| Path | Kind | Purpose |
|---|---|---|
| `/login` | page | Email + password sign-in; honours a validated `?next=` |
| `/signup` | page | Name, email, password; goes to `/verify-email` when confirmation is on |
| `/verify-email` | page | "Check your inbox" |
| `/forgot-password` | page | Sends reset link; same answer whether or not the account exists |
| `/reset-password` | page | New password form when the recovery session exists, otherwise "link expired" |
| `/auth/confirm` | route handler | Exchanges email links (`token_hash` **or** `code`) for a session |
| `/auth/error` | page | Expired / invalid / not-configured link messages |
| `/app` | route handler | Post-sign-in entry; Phase 2 sends to preview workspace `/w/acme` |

**Key files**

- `src/proxy.ts` — refreshes the session on every request (`getClaims()`), redirects signed-out users from `/app` and `/w/*`, and sends signed-in users away from `/login` and `/signup`.
- `src/lib/supabase/{env,server,proxy}.ts` — Supabase clients. No browser client yet (first needed for Realtime in Phase 8).
- `src/lib/auth/session.ts` — DAL: `getCurrentUser()` (React `cache`, verified JWT claims) and `requireUser()`.
- `src/lib/auth/routes.ts` — route constants + `safeRedirectPath()` (open-redirect guard).
- `src/features/auth/` — `schemas.ts` (Zod, shared client and server), `actions.ts` (server actions), `errors.ts` (Supabase error → message), `hooks/use-auth-submit.ts`, `components/*` (forms, TextField, FormFeedback…).
- Workspace layout header now calls `requireUser()`; the user menu shows real name, email and initials and has a working **Log out**.
- `docs/supabase-setup.md` — step-by-step project, keys, URL config and email template setup.

## Verified

- `npm run check` ✔ (typecheck + lint + 32 Vitest tests: redirect guard, schemas, initials, LoginForm component).
- `npm run build` ✔ — auth pages static or PPR; `/reset-password` stays per-request even if built without keys.
- Browser smoke test on the production build, **without Supabase keys**:
  - `/w/acme/projects?view=grid` → `/login?next=%2Fw%2Facme%2Fprojects%3Fview%3Dgrid` ✔; `/app` → `/login?next=%2Fapp` ✔
  - Client-side validation on login and signup ✔; server action returns the "not set up" message ✔
  - `/auth/confirm` without keys → `/auth/error?reason=not_configured` ✔; no console errors.
- **Not yet verified (needs Supabase keys):** real sign-up, email confirmation, sign-in, sign-out, password reset, session refresh.

## Important architectural decisions

1. **Cache Components kept on.** Anything reading `params`/cookies sits inside `<Suspense>` with same-size skeletons; the shell frame prerenders statically.
2. **Workspace comes from the URL** (`/w/[workspace]`), not client state.
3. **Own sidebar instead of shadcn's sidebar block.** It gives an original look, and the collapse state is applied before paint.
4. **No fake data.** Unconnected values render as "—" or empty states.
5. **Three layers of auth.** The proxy is an optimistic redirect for UX. The DAL (`requireUser`) re-verifies on the server. RLS in Postgres (Phase 3) is the real boundary.
6. **`getClaims()` everywhere for identity, never `getSession()`.** Claims are JWT-signature verified. `getUser()` (Auth server round trip) is used before the sensitive password change.
7. **Server actions take `unknown` and re-validate** with the same Zod schema the form uses. Redirect targets go through `safeRedirectPath`. Email link URLs are built from `NEXT_PUBLIC_SITE_URL`, never from the Host header.
8. **No account enumeration.** Password reset always gives the same answer; Supabase's sign-up returns no session for an existing email, so it also lands on `/verify-email`.
9. **`user_metadata.full_name` is display-only.** Roles and permissions will live in `workspace_members` (Phase 3), never in client-editable metadata.
10. **Test environment:** Vitest defaults to `node`; component tests opt into jsdom per file. `@vitejs/plugin-react` was not installed: Vitest handles TSX itself, and the plugin's Babel peer deps conflict with shadcn's.

## Outstanding issues / notes

- **Supabase project not created yet.** Follow `docs/supabase-setup.md`, then run the manual checks below.
- After sign-in everyone lands in the preview workspace `/w/acme`; Phase 3 replaces this with real memberships and `/onboarding`.
- Workspace name in the switcher is still derived from the URL slug (Phase 3).
- Docker Desktop is not installed. It is needed for the local Supabase CLI stack, which is recommended for Phase 3 migrations and tests.
- Email provider (Resend/SMTP) is still undecided. The built-in sender allows only 2 emails per hour, so a provider is needed before Phase 7 invitations.
- Playwright E2E auth tests are not written yet; they need a test Supabase project (Phase 10, or earlier once local Supabase runs).

## Manual verification checklist (once keys are in `.env.local`)

1. Sign up → "Check your inbox" → click the email link → you land in `/w/acme`, and the avatar menu shows your name.
2. Log out → `/login`; visiting `/w/acme` redirects to `/login?next=…`; sign in → back to that page.
3. While signed in, visiting `/login` redirects to the app.
4. Forgot password → email → link → `/reset-password` form → new password works on the next sign-in.
5. Wrong password → "Incorrect email or password."

## Next steps

1. Create the Supabase project and finish the manual checklist above.
2. Phase 3: Supabase CLI + migrations, `profiles` (trigger from `auth.users`), `workspaces`, `workspace_members`, RLS, onboarding (create workspace), and real workspace switching.
