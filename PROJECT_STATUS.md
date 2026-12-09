# NexusFlow — Project Status

_Last updated: 2026-12-09 (end of Phase 1)_

## Progress checklist

- [x] **Phase 0 — Product planning** (architecture, screens, journeys, ERD, design system)
- [x] **Phase 1 — Foundation**
- [ ] Phase 2 — Authentication (Supabase Auth)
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
| @playwright/test | 1.65 (installed early for visual checks) |

## Current implementation (Phase 1)

- Design tokens (dark default + light) in `src/app/globals.css`, mapped onto shadcn's variable names plus NexusFlow extensions (`surface`, `surface-raised`, `border-strong`, `subtle`, status and chart colours).
- Pre-paint preferences script (`src/lib/preferences/script.ts`) applies theme and sidebar-collapsed state from `localStorage` before first paint — no flash, no `next-themes`.
- App shell at `/w/[workspace]`: collapsible sidebar (`[` to toggle), mobile sheet nav, header with search trigger (disabled until 9b), notifications popover (empty state), theme menu, account menu.
- `G` then `D/M/P/C/T/R/S` navigation shortcuts.
- Dashboard layout with honest empty states — all stats show "—" until real queries exist.
- Placeholder pages for every nav destination stating which phase delivers them.
- Minimal landing page, 404 page, workspace error boundary.

## Verified

- `npm run typecheck` ✔ · `npm run lint` ✔ · `npm run build` ✔ (workspace routes are Partial Prerender)
- Playwright screenshots at 1440px (dark, light, collapsed) and 390px mobile; no console errors; `G P` shortcut and `[` collapse confirmed.

## Important architectural decisions

1. **Cache Components kept on.** Anything reading `params`/cookies sits inside `<Suspense>` with same-size skeletons; the shell frame prerenders statically.
2. **Workspace comes from the URL** (`/w/[workspace]`), not client state.
3. **Own sidebar instead of shadcn's sidebar block** — original look, and collapse state is applied pre-paint via `html[data-sidebar]` + a `sidebar-collapsed:` Tailwind variant.
4. **No fake data.** Unconnected values render as "—" or empty states.

## Outstanding issues / notes

- Workspace name in the switcher is derived from the URL slug; replaced by DB data in Phase 3.
- Docker Desktop is not installed — needed for local Supabase (recommended before Phase 3).
- Email provider (Resend/SMTP) decision pending — needed by Phase 7, ideally Phase 2.

## Next steps

Phase 2: create Supabase project, install `@supabase/ssr` + `@supabase/supabase-js`, auth pages, `proxy.ts` session refresh, protected routes.
