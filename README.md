# NexusFlow

Project and team management SaaS built with Next.js, Supabase and Tailwind CSS.

> Work in progress — see [PROJECT_STATUS.md](PROJECT_STATUS.md) for the current phase.
> The full README (screenshots, architecture, setup) is written in Phase 10.

## Quick start

```bash
npm install
cp .env.example .env.local   # then add your Supabase keys
npm run dev
```

Accounts need a Supabase project. Follow [docs/supabase-setup.md](docs/supabase-setup.md)
first. Without keys the app still runs, but sign-in forms explain that
authentication isn't configured.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run typecheck` | Generate route types + TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit and component tests (Vitest) |
| `npm run check` | Typecheck + lint + tests |
