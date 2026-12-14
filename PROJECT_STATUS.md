# NexusFlow — Project Status

_Last updated: 2026-12-13 (Phase 4 built and applied to Supabase; owner walkthrough pending)_

## Progress checklist

- [x] **Phase 0 — Product planning** (architecture, screens, journeys, ERD, design system)
- [x] **Phase 1 — Foundation**
- [x] **Phase 2 — Authentication** (verified by the owner against Supabase)
- [x] **Phase 3 — Database, workspaces, RLS** (verified by the owner; committed)
- [x] **Phase 4 — Projects** (verified by the owner; committed)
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
| supabase (CLI) / postgres (test client) | 3.6 / 4.3 |
| @playwright/test | 1.65 |
| cmdk / sonner | 1.1 / 2.0 (member picker, toasts) |
| @types/node | 24 (matches local Node 24.19; required by Vitest 5) |

## Phase 4 — what exists

- Migration `supabase/migrations/20261213200000_projects.sql` (applied):
  - `projects` (name, description, status `planned|active|on_hold|completed`, colour key, start/due dates, `archived_at`) and `project_members` (role `lead|member`).
  - `project_members` has composite foreign keys: the project must be in the same workspace, and the person must be a workspace member. Leaving a workspace removes you from its projects.
  - RLS: owners/admins see and manage every project; others see only projects they belong to. A project is managed by owners/admins, or by its lead while that lead is still a manager. Only owners/admins/managers can be leads (trigger). Anyone can leave a project.
  - `create_project()` RPC creates the project, makes the caller lead and adds the chosen members in one transaction. Direct inserts into `projects` are blocked.
- Projects page: Active/Archived toggle with counts, search, grid/list view (kept in the URL), empty states, "New project" dialog (name, description, status, colour, dates, members).
- Project page: header with Edit and "…" menu (edit, archive/restore, leave, delete with confirmation), archived banner with Restore, About, Details, Members (add, change role, remove), and a "Tasks are coming soon" panel.
- Dashboard: "Active projects" count and a recent-projects panel are now real data.
- Toast notifications (`sonner`, themed with the app's own theme hook) for one-click actions.
- DB tests moved their helpers into `tests/db/helpers.ts`; `tests/db/projects.test.ts` adds 11 tests (23 in total).

## Phase 3 — what exists

**Database** (`supabase/migrations/20261213100000_profiles_and_workspaces.sql`, applied to the hosted project)

| Table | Purpose |
|---|---|
| `profiles` | One row per `auth.users` row (trigger on sign-up; email synced on change). `full_name`, `avatar_url`, `last_workspace_id`. |
| `workspaces` | `name` (2–60), unique `slug` (3–40, `a-z0-9` + single hyphens), `created_by`. |
| `workspace_members` | `(workspace_id, user_id)` unique, `role` enum `owner/admin/manager/member`. |

- RLS is on for all three tables. `anon` has no table access. Membership checks are `SECURITY DEFINER` helpers in a non-exposed `private` schema.
- Policies: members see their workspaces and teammates; owner/admin update a workspace; only an owner deletes one; users edit only their own `full_name`/`avatar_url`/`last_workspace_id` (column grants).
- No direct INSERTs. `public.create_workspace(name, slug)` creates the workspace plus the owner membership atomically, with a limit of 10 owned workspaces.
- Trigger: a workspace can never lose its last owner. Cascades from deleting the workspace or the user are allowed.
- Backfilled a profile for the one account created in Phase 2.

**App**

- `/app` → last workspace → first membership → `/onboarding`.
- `/onboarding` creates the first workspace, or another one from the switcher. The URL slug follows the name until edited.
- Workspace layout resolves the slug through the user's memberships. A non-member gets a 404, the same as a missing workspace.
- Switcher lists real workspaces with roles; switching remembers `last_workspace_id`.
- **Settings (redesigned)**: two-column layout with grouped side nav (Account: Profile, Security, Appearance, Notifications *soon*; Workspace: General, Members *soon*); a tab row on mobile. `/settings` redirects to `/settings/profile`.
  - Every setting is its own card with a footer (hint on the left, action on the right). Save stays disabled until something changes; a success tick shows in the footer.
  - Profile: display name with live initials avatar; email (read-only).
  - Security: change password; sign out all other sessions.
  - Appearance: theme picker with Dark / Light / System preview tiles.
  - Workspace → General: rename; change URL (with warning); **delete workspace** (owner only, confirm by typing the name, re-checked on the server).
- Placeholder pages (Projects, My tasks, Calendar, Notifications, Reports, Team) use one "In development" layout listing what is coming, instead of phase numbers.
- Dashboard greets by first name and workspace name. Stats remain "—" until Phase 4–5.
- Shared form kit: `src/components/forms/*`, `src/hooks/use-action-submit.ts`, `src/lib/action-result.ts`.
- `src/features/workspaces/{schemas,roles,queries,actions,types}.ts`, `src/features/profile/*`.
- Types generated from the live DB: `npm run db:types` → `src/lib/supabase/database.types.ts`.

**Scripts:** `npm run db:push` (apply migrations), `npm run db:types`, `npm run test:db` (RLS suite, rolled back), `npm test` (unit). `scripts/supabase-cli.mjs` reads `SUPABASE_DB_URL` from `.env.local`, so the password never appears in scripts.

**Verified**

- `npm run check` ✔ (32 unit tests), `npm run build` ✔.
- `npm run test:db` ✔: **12/12 RLS tests on the live database** (outsiders see nothing; no self-joining; only owner/admin rename; only owner deletes; can't edit email or others' profiles; last-owner guard; slug validation and uniqueness; anon blocked). All in rolled-back transactions; confirmed no rows were left behind.
- Signed-out routing for `/onboarding`, `/app` and `/w/*` → `/login?next=…` ✔.
- **Pending:** signed-in click-through by the owner (creating a temporary test user directly in `auth.users` was declined by the safety policy).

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

- Phase 4: `npm run check` ✔ (35 unit tests), `npm run build` ✔, `npm run test:db` ✔ (23 RLS tests on the live DB, all rolled back).
- Phase 4 screens checked in a production build with sample data (temporary preview page, since removed): grid, list, archived tab, create dialog with date validation, actions menu, members panel, mobile. No console errors.
- **Not yet verified by clicking through with a real account:** creating, editing, archiving, deleting projects and managing members against the database.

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

- Vitest occasionally fails with "failed to find the current suite" on the first run after a package install; rerunning passes. Seen three times, not reproducible otherwise.
- Project progress needs tasks (Phase 5); cards and the dashboard show no progress numbers until then.

- Member management (invite, change role, remove, leave) has no write policies yet; it arrives in Phase 7 with invitations.
- Docker Desktop is not installed, so migrations and RLS tests run against the hosted project (tests roll back). A local stack would be safer for destructive experiments.
- Email provider (Resend/SMTP) is still undecided. The built-in sender allows only 2 emails per hour, so a provider is needed before Phase 7 invitations.
- Playwright E2E auth tests are not written yet; they need a test Supabase project (Phase 10, or earlier once local Supabase runs).

## Phase 2 manual checklist (done)

1. Sign up → "Check your inbox" → click the email link → you land in `/w/acme`, and the avatar menu shows your name.
2. Log out → `/login`; visiting `/w/acme` redirects to `/login?next=…`; sign in → back to that page.
3. While signed in, visiting `/login` redirects to the app.
4. Forgot password → email → link → `/reset-password` form → new password works on the next sign-in.
5. Wrong password → "Incorrect email or password."

## Phase 3 manual check (owner)

1. Open http://localhost:3000 → sign in → you land on **Create your workspace** → create one.
2. Dashboard says "Welcome back, <first name>" and the sidebar shows the workspace.
3. Settings → Profile: change your name → header avatar initials update.
4. Settings → General: rename it; change the URL → you are moved to the new URL.
5. Settings → Security: change your password, then sign in with the new one. Settings → Appearance: switch theme.
6. Sidebar menu → Create workspace → make a second one → switch between them; sign out and in → you land in the last one used.
7. Open `/w/some-random-slug` → "not found".

## Phase 4 manual check (owner)

1. Projects → New project → fill it in (try a due date before the start date: it's refused) → you land on the project page as Lead.
2. Edit the project; archive it (banner appears) and restore it; switch the list between grid and list; search.
3. If you have a second account in the workspace: add them, change their role, remove them.
4. Delete a test project → you're back on the list. Dashboard shows the right "Active projects" count.

## Next steps

1. Owner completes the Phase 4 manual check above; then commit and push Phase 4.
2. Phase 5 — Tasks: tasks, assignees, labels, subtasks with RLS; create/edit/detail; priorities and deadlines; project progress.
