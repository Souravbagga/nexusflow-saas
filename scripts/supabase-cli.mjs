#!/usr/bin/env node
/*
 * Runs the Supabase CLI against the hosted database, reading its connection
 * string from .env.local, so the password never appears in package.json,
 * shell history or process listings of npm scripts.
 *
 *   node scripts/supabase-cli.mjs db push --yes --remote
 *   node scripts/supabase-cli.mjs gen types typescript --schema public --remote
 *
 * A bare `--remote` flag is expanded to `--remote=<SUPABASE_DB_URL>`.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const dbUrl = process.env.SUPABASE_DB_URL;
const args = process.argv.slice(2);

if (args.includes("--remote")) {
  if (!dbUrl) {
    console.error(
      "SUPABASE_DB_URL is not set. Add it to .env.local (see docs/supabase-setup.md, step 7).",
    );
    process.exit(1);
  }
  args[args.indexOf("--remote")] = `--remote=${dbUrl}`;
}

const result = spawnSync("npx", ["--no-install", "supabase", ...args], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
