/*
 * Shared helpers for the database tests. Each test runs in a transaction
 * that is rolled back, so nothing is left behind.
 */
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import postgres from "postgres";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const dbUrl = process.env.SUPABASE_DB_URL;

export const sql = dbUrl ? postgres(dbUrl, { prepare: false, max: 1, onnotice: () => {} }) : null;
/** Call from afterAll in each test file. */
export async function closeDb() {
  await sql?.end();
}

export type Tx = postgres.TransactionSql;
const ROLLBACK = Symbol("rollback");

/** Runs `fn` in a transaction and always rolls it back. */
export async function inRollback(fn: (tx: Tx) => Promise<void>) {
  try {
    await sql!.begin(async (tx) => {
      await fn(tx);
      throw ROLLBACK;
    });
  } catch (error) {
    if (error !== ROLLBACK) throw error;
  }
}

export async function createUser(tx: Tx, fullName: string) {
  const id = randomUUID();
  await tx`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`rls-test-${id}@example.test`}, ${tx.json({ full_name: fullName })}, now(), now())
  `;
  return id;
}

/** Switches the transaction to "a request from this user", like PostgREST does. */
export async function actAs(tx: Tx, userId: string | null) {
  await tx`reset role`;
  if (userId === null) {
    await tx`select set_config('request.jwt.claims', ${JSON.stringify({ role: "anon" })}, true)`;
    await tx`set local role anon`;
    return;
  }
  await tx`select set_config('request.jwt.claims', ${JSON.stringify({ sub: userId, role: "authenticated" })}, true)`;
  await tx`set local role authenticated`;
}

/** Back to the migration owner, for test setup that bypasses RLS. */
export async function actAsAdmin(tx: Tx) {
  await tx`reset role`;
}

export async function createWorkspaceAs(tx: Tx, userId: string, name: string, slug: string) {
  await actAs(tx, userId);
  const [workspace] = await tx<{ id: string; slug: string }[]>`
    select id, slug from public.create_workspace(${name}, ${slug})
  `;
  return workspace;
}

export function uniqueSlug(prefix: string) {
  return `${prefix}-${randomUUID().slice(0, 8)}`;
}

/**
 * Postgres error code of a statement expected to fail, e.g. 42501 =
 * insufficient privilege. It runs in a savepoint: in Postgres one failed
 * statement aborts the whole transaction, and the test needs to continue.
 */
export async function errorCode(
  tx: Tx,
  run: (sp: postgres.TransactionSql) => Promise<unknown>,
): Promise<string | undefined> {
  try {
    await tx.savepoint((sp) => run(sp));
    return undefined;
  } catch (error) {
    return (error as { code?: string }).code;
  }
}

/** Adds an existing user to a workspace, bypassing RLS (test setup only). */
export async function addMember(
  tx: Tx,
  workspaceId: string,
  userId: string,
  role: "owner" | "admin" | "manager" | "member",
) {
  await actAsAdmin(tx);
  await tx`insert into public.workspace_members (workspace_id, user_id, role) values (${workspaceId}, ${userId}, ${role})`;
}
