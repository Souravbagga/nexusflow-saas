# Supabase setup

NexusFlow uses Supabase for authentication (Phase 2) and for the Postgres
database with Row Level Security (Phase 3 onwards). This guide gets a hosted
project ready for local development. It takes about 10 minutes.

## 1. Create a project

1. Sign up at <https://supabase.com> (free tier is enough).
2. **New project**: pick an organization, name it `nexusflow`, generate a
   strong database password and **save it in a password manager**. You need
   it for migrations in Phase 3.
3. Choose the region closest to you, then wait for provisioning (about 2 minutes).

## 2. Add the keys to `.env.local`

1. In the project, open **Project Settings → API Keys**. You can also use the
   **Connect** button at the top of the dashboard.
2. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_…`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. Create the file:

   ```bash
   cp .env.example .env.local
   # then paste the two values into .env.local
   ```

4. Restart `npm run dev`. Next.js only reads env files on startup.

Do **not** copy the secret key (`sb_secret_…`) yet. Nothing needs it before
the seed script, and it bypasses Row Level Security.

## 3. Auth URL configuration

**Authentication → URL Configuration**

| Setting | Value |
|---|---|
| Site URL | `http://localhost:3000` (change it to the Vercel URL in Phase 10) |
| Redirect URLs | `http://localhost:3000/**` |

Email links may only redirect to URLs on this allow-list.

## 4. Email templates (recommended)

The default templates use a `?code=` link, which only works in **the same
browser** that started sign-up or the reset. A user who signs up on a laptop
and opens the email on a phone would get an "invalid link" page.

The `token_hash` links below work in any browser. Edit them in
**Authentication → Emails → Templates**:

**Confirm signup** — replace the link's `href` with:

```
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/app
```

**Reset password** — replace the link's `href` with:

```
{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password
```

The app's `/auth/confirm` route accepts both link styles, so this step is
optional, but it is strongly recommended.

## 5. Email delivery limits

Supabase's built-in email sender is for testing only: it sends **2 emails per
hour**, and only to addresses of your project's team members. That is enough
to try sign-up yourself. Before inviting real users (Phase 7), configure a
custom SMTP provider such as Resend, Postmark or SES under
**Authentication → Emails → SMTP Settings**.

To skip email confirmation while developing, turn off **Confirm email** under
**Authentication → Sign In / Providers → Email**. Sign-up then signs you in
immediately. Turn it back on before deploying.

## 6. Password policy (optional)

The app requires at least 8 characters with a letter and a number. To make
Supabase enforce the same rule, set it under **Authentication → Sign In /
Providers → Email**:

- Minimum password length: 8
- Password requirements: letters and digits

## 7. Database access for migrations (Phase 3)

The app's tables are created by SQL migrations in `supabase/migrations/`.
To apply them, the Supabase CLI needs a database connection string.

1. In the dashboard, click **Connect** (top bar) → **Connection string**.
2. Choose **Session pooler** (port `5432`). It works on any network; the
   "Direct connection" only works over IPv6.
3. Copy the URI and replace `[YOUR-PASSWORD]` with your database password.
   Forgot it? **Project Settings → Database → Reset database password.**
   If the password contains `@`, `:`, `/`, `?` or `#`, URL-encode them
   (for example `@` → `%40`), or reset to a password without them.
4. Add it to `.env.local`:

   ```
   SUPABASE_DB_URL=postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
   ```

This string gives full database access. Keep it only in `.env.local`, which
Git ignores. Never put it in a `NEXT_PUBLIC_` variable.

Then:

```bash
npm run db:push    # apply new migrations to the hosted database
npm run db:types   # regenerate src/lib/supabase/database.types.ts
npm run test:db    # run the Row Level Security tests (rolled back, nothing saved)
```
