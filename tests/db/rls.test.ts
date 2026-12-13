/*
 * Row Level Security tests, run against a real Postgres (your Supabase
 * project). They prove that the database itself, not the UI, enforces who
 * can see and change what.
 *
 * Every test runs inside a transaction that is rolled back, so nothing is
 * left behind, not even the fake users.
 *
 * Needs SUPABASE_DB_URL in .env.local (see docs/supabase-setup.md).
 * Skipped when it is missing.
 *
 *   npm run test:db
 */
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { afterAll, describe, expect, it } from "vitest";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const dbUrl = process.env.SUPABASE_DB_URL;

const sql = dbUrl ? postgres(dbUrl, { prepare: false, max: 1, onnotice: () => {} }) : null;
afterAll(async () => {
  await sql?.end();
});

type Tx = postgres.TransactionSql;
const ROLLBACK = Symbol("rollback");

/** Runs `fn` in a transaction and always rolls it back. */
async function inRollback(fn: (tx: Tx) => Promise<void>) {
  try {
    await sql!.begin(async (tx) => {
      await fn(tx);
      throw ROLLBACK;
    });
  } catch (error) {
    if (error !== ROLLBACK) throw error;
  }
}

async function createUser(tx: Tx, fullName: string) {
  const id = randomUUID();
  await tx`
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
    values (${id}, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            ${`rls-test-${id}@example.test`}, ${tx.json({ full_name: fullName })}, now(), now())
  `;
  return id;
}

/** Switches the transaction to "a request from this user", like PostgREST does. */
async function actAs(tx: Tx, userId: string | null) {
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
async function actAsAdmin(tx: Tx) {
  await tx`reset role`;
}

async function createWorkspaceAs(tx: Tx, userId: string, name: string, slug: string) {
  await actAs(tx, userId);
  const [workspace] = await tx<{ id: string; slug: string }[]>`
    select id, slug from public.create_workspace(${name}, ${slug})
  `;
  return workspace;
}

function uniqueSlug(prefix: string) {
  return `${prefix}-${randomUUID().slice(0, 8)}`;
}

/**
 * Postgres error code of a statement expected to fail, e.g. 42501 =
 * insufficient privilege. It runs in a savepoint: in Postgres one failed
 * statement aborts the whole transaction, and the test needs to continue.
 */
async function errorCode(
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

describe.skipIf(!sql)("RLS: profiles and workspaces", () => {
  it("creates a profile on sign-up, with a trimmed name", () =>
    inRollback(async (tx) => {
      const userId = await createUser(tx, "  Ada Lovelace  ");
      const [profile] = await tx`select full_name, email from public.profiles where id = ${userId}`;
      expect(profile.full_name).toBe("Ada Lovelace");
      expect(profile.email).toContain("@example.test");
    }));

  it("create_workspace makes the caller owner and remembers the workspace", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));

      const [member] = await tx`
        select role from public.workspace_members where workspace_id = ${workspace.id} and user_id = ${alice}
      `;
      expect(member.role).toBe("owner");
      const [profile] = await tx`select last_workspace_id from public.profiles where id = ${alice}`;
      expect(profile.last_workspace_id).toBe(workspace.id);
    }));

  it("outsiders see nothing of a workspace or its people", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const bob = await createUser(tx, "Bob");
      const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));

      await actAs(tx, bob);
      expect(await tx`select 1 from public.workspaces where id = ${workspace.id}`).toHaveLength(0);
      expect(await tx`select 1 from public.workspace_members where workspace_id = ${workspace.id}`).toHaveLength(0);
      expect(await tx`select 1 from public.profiles where id = ${alice}`).toHaveLength(0);
      // Bob still sees himself.
      expect(await tx`select 1 from public.profiles where id = ${bob}`).toHaveLength(1);
    }));

  it("members see their workspace and teammates' profiles", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const bob = await createUser(tx, "Bob");
      const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));
      await actAsAdmin(tx);
      await tx`insert into public.workspace_members (workspace_id, user_id, role) values (${workspace.id}, ${bob}, 'member')`;

      await actAs(tx, bob);
      expect(await tx`select 1 from public.workspaces where id = ${workspace.id}`).toHaveLength(1);
      expect(await tx`select 1 from public.workspace_members where workspace_id = ${workspace.id}`).toHaveLength(2);
      expect(await tx`select 1 from public.profiles where id = ${alice}`).toHaveLength(1);
    }));

  it("blocks writes that must go through trusted functions", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const bob = await createUser(tx, "Bob");
      const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));

      await actAs(tx, bob);
      // No direct workspace inserts (would skip creating the owner membership).
      expect(
        await errorCode(tx, (sp) => sp`insert into public.workspaces (name, slug) values ('Evil', ${uniqueSlug("evil")})`),
      ).toBe("42501");
      // No joining someone else's workspace by writing a membership row.
      expect(
        await errorCode(tx, (sp) =>
          sp`insert into public.workspace_members (workspace_id, user_id, role) values (${workspace.id}, ${bob}, 'owner')`,
        ),
      ).toBe("42501");
    }));

  it("only owners and admins can rename a workspace", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const bob = await createUser(tx, "Bob");
      const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));
      await actAsAdmin(tx);
      await tx`insert into public.workspace_members (workspace_id, user_id, role) values (${workspace.id}, ${bob}, 'manager')`;

      await actAs(tx, bob);
      const asManager = await tx`update public.workspaces set name = 'Hacked' where id = ${workspace.id} returning id`;
      expect(asManager).toHaveLength(0);

      await actAs(tx, alice);
      const asOwner = await tx`update public.workspaces set name = 'Acme Inc' where id = ${workspace.id} returning name`;
      expect(asOwner[0].name).toBe("Acme Inc");
    }));

  it("only owners can delete a workspace, and memberships go with it", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const bob = await createUser(tx, "Bob");
      const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));
      await actAsAdmin(tx);
      await tx`insert into public.workspace_members (workspace_id, user_id, role) values (${workspace.id}, ${bob}, 'admin')`;

      await actAs(tx, bob);
      expect(await tx`delete from public.workspaces where id = ${workspace.id} returning id`).toHaveLength(0);

      await actAs(tx, alice);
      expect(await tx`delete from public.workspaces where id = ${workspace.id} returning id`).toHaveLength(1);
      await actAsAdmin(tx);
      expect(await tx`select 1 from public.workspace_members where workspace_id = ${workspace.id}`).toHaveLength(0);
    }));

  it("users can edit their name but not their email, or other people's profiles", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const bob = await createUser(tx, "Bob");
      const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));
      await actAsAdmin(tx);
      await tx`insert into public.workspace_members (workspace_id, user_id, role) values (${workspace.id}, ${bob}, 'member')`;

      await actAs(tx, alice);
      const own = await tx`update public.profiles set full_name = 'Alice Smith' where id = ${alice} returning full_name`;
      expect(own[0].full_name).toBe("Alice Smith");
      expect(await errorCode(tx, (sp) => sp`update public.profiles set email = 'x@evil.test' where id = ${alice}`)).toBe("42501");

      // Bob is a teammate, so Alice can see his profile, but not change it.
      const other = await tx`update public.profiles set full_name = 'Hacked' where id = ${bob} returning id`;
      expect(other).toHaveLength(0);
    }));

  it("can't point last_workspace_id at a workspace you're not in", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const bob = await createUser(tx, "Bob");
      const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));

      await actAs(tx, bob);
      expect(
        await errorCode(tx, (sp) => sp`update public.profiles set last_workspace_id = ${workspace.id} where id = ${bob}`),
      ).toBe("42501");
    }));

  it("a workspace always keeps at least one owner", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));
      await actAsAdmin(tx);

      // Even the database admin can't remove the last owner.
      expect(
        await errorCode(tx, (sp) =>
          sp`update public.workspace_members set role = 'admin' where workspace_id = ${workspace.id} and user_id = ${alice}`,
        ),
      ).toBe("P0001");
      expect(
        await errorCode(tx, (sp) =>
          sp`delete from public.workspace_members where workspace_id = ${workspace.id} and user_id = ${alice}`,
        ),
      ).toBe("P0001");
    }));

  it("validates slugs and rejects duplicates", () =>
    inRollback(async (tx) => {
      const alice = await createUser(tx, "Alice");
      const slug = uniqueSlug("taken");
      await createWorkspaceAs(tx, alice, "First", slug);

      expect(await errorCode(tx, (sp) => sp`select public.create_workspace('Second', ${slug})`)).toBe("23505");
      expect(await errorCode(tx, (sp) => sp`select public.create_workspace('Bad', 'Not A Slug!')`)).toBe("23514");
    }));

  it("signed-out requests can't read anything", () =>
    inRollback(async (tx) => {
      await actAs(tx, null);
      expect(await errorCode(tx, (sp) => sp`select 1 from public.profiles limit 1`)).toBe("42501");
      expect(await errorCode(tx, (sp) => sp`select 1 from public.workspaces limit 1`)).toBe("42501");
      expect(await errorCode(tx, (sp) => sp`select public.create_workspace('X', 'anon-ws')`)).toBe("42501");
    }));
});
