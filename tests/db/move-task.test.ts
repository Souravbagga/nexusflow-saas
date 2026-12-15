/*
 * Tests for move_task(): Kanban moves, ordering and stale-update protection.
 *
 *   npm run test:db
 */
import { afterAll, describe, expect, it } from "vitest";
import {
  actAs,
  actAsAdmin,
  addMember,
  closeDb,
  createUser,
  createWorkspaceAs,
  errorCode,
  inRollback,
  sql,
  uniqueSlug,
  type Tx,
} from "./helpers";

type TaskRow = { id: string; status: string; position: number; version: number };

async function setup(tx: Tx) {
  const alice = await createUser(tx, "Alice");
  const mia = await createUser(tx, "Mia");
  const max = await createUser(tx, "Max");
  const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));
  await addMember(tx, workspace.id, mia, "manager");
  await addMember(tx, workspace.id, max, "member");
  await actAs(tx, mia);
  const [project] = await tx<{ id: string }[]>`
    select id from public.create_project(${workspace.id}, 'Website', '', 'active', 'violet', null, null, ${[max]}::uuid[])
  `;
  const task = async (title: string, status = "todo", assignees: string[] = []) => {
    await actAs(tx, mia);
    const [row] = await tx<TaskRow[]>`
      select id, status, position, version from public.create_task(
        ${project.id}, ${title}, '', ${status}::public.task_status, 'none', null, ${assignees}::uuid[], '{}'::uuid[]
      )
    `;
    return row;
  };
  return { alice, mia, max, workspace, project, task };
}

/** The task's current version, as the board would have loaded it. */
async function current(tx: Tx, id: string) {
  const [row] = await tx<TaskRow[]>`select id, status, position, version from public.tasks where id = ${id}`;
  return row;
}

async function move(tx: Tx, id: string, status: string, after: string | null, before: string | null, seen: number) {
  const [row] = await tx<TaskRow[]>`
    select id, status, position, version
    from public.move_task(${id}, ${status}::public.task_status, ${after}, ${before}, ${seen}::int)
  `;
  return row;
}

async function column(tx: Tx, projectId: string, status: string) {
  const rows = await tx<{ title: string }[]>`
    select title from public.tasks where project_id = ${projectId} and status = ${status}::public.task_status
    order by position
  `;
  return rows.map((r) => r.title);
}

afterAll(async () => {
  await closeDb();
});

describe.skipIf(!sql)("move_task", () => {
  it("moves a task into another column between two tasks", () =>
    inRollback(async (tx) => {
      const { mia, project, task } = await setup(tx);
      const a = await task("A", "in_progress");
      const b = await task("B", "in_progress");
      const moving = await task("Moving");

      await actAs(tx, mia);
      const moved = await move(tx, moving.id, "in_progress", a.id, b.id, (await current(tx, moving.id)).version);
      expect(moved.status).toBe("in_progress");
      expect(await column(tx, project.id, "in_progress")).toEqual(["A", "Moving", "B"]);
      expect(await column(tx, project.id, "todo")).toEqual([]);
    }));

  it("reorders within a column, to the top and to the bottom", () =>
    inRollback(async (tx) => {
      const { mia, project, task } = await setup(tx);
      const a = await task("A");
      const b = await task("B");
      const c = await task("C");

      await actAs(tx, mia);
      await move(tx, c.id, "todo", null, a.id, (await current(tx, c.id)).version);
      expect(await column(tx, project.id, "todo")).toEqual(["C", "A", "B"]);
      await move(tx, c.id, "todo", b.id, null, (await current(tx, c.id)).version);
      expect(await column(tx, project.id, "todo")).toEqual(["A", "B", "C"]);
    }));

  it("refuses a move based on an outdated copy of the task", () =>
    inRollback(async (tx) => {
      const { mia, task } = await setup(tx);
      const a = await task("A");
      const seen = (await current(tx, a.id)).version;

      // Someone else edits the task after the board loaded it.
      await actAs(tx, mia);
      await tx`update public.tasks set title = 'A (edited)' where id = ${a.id}`;

      expect(await errorCode(tx, (sp) => sp`select public.move_task(${a.id}, 'done', null, null, ${seen}::int)`)).toBe(
        "40001",
      );
    }));

  it("lets assignees move their own tasks, but not other people's", () =>
    inRollback(async (tx) => {
      const { max, task } = await setup(tx);
      const mine = await task("Mine", "todo", [max]);
      const notMine = await task("Not mine");

      await actAs(tx, max);
      const moved = await move(tx, mine.id, "done", null, null, (await current(tx, mine.id)).version);
      expect(moved.status).toBe("done");

      const seen = (await current(tx, notMine.id)).version;
      expect(
        await errorCode(tx, (sp) => sp`select public.move_task(${notMine.id}, 'done', null, null, ${seen}::int)`),
      ).toBe("42501");
    }));

  it("people who can't see the project get 'not found'", () =>
    inRollback(async (tx) => {
      const { task } = await setup(tx);
      const a = await task("A");
      const seen = (await current(tx, a.id)).version;
      await actAsAdmin(tx);
      const outsider = await createUser(tx, "Eve");

      await actAs(tx, outsider);
      expect(await errorCode(tx, (sp) => sp`select public.move_task(${a.id}, 'done', null, null, ${seen}::int)`)).toBe(
        "P0002",
      );
    }));

  it("rejects neighbours from another column", () =>
    inRollback(async (tx) => {
      const { mia, task } = await setup(tx);
      const a = await task("A");
      const other = await task("Other", "done");

      await actAs(tx, mia);
      const seen = (await current(tx, a.id)).version;
      expect(
        await errorCode(tx, (sp) => sp`select public.move_task(${a.id}, 'in_progress', ${other.id}, null, ${seen}::int)`),
      ).toBe("22023");
    }));

  it("renumbers a column when there is no room left between two tasks", () =>
    inRollback(async (tx) => {
      const { mia, project, task } = await setup(tx);
      const a = await task("A");
      const b = await task("B");
      const moving = await task("Moving", "done");
      await actAsAdmin(tx);
      await tx`update public.tasks set position = 1 where id = ${a.id}`;
      await tx`update public.tasks set position = 1.0000000001 where id = ${b.id}`;

      await actAs(tx, mia);
      await move(tx, moving.id, "todo", a.id, b.id, (await current(tx, moving.id)).version);
      expect(await column(tx, project.id, "todo")).toEqual(["A", "Moving", "B"]);
    }));

  it("archived projects can't be rearranged", () =>
    inRollback(async (tx) => {
      const { mia, project, task } = await setup(tx);
      const a = await task("A");
      await actAs(tx, mia);
      await tx`update public.projects set archived_at = now() where id = ${project.id}`;
      const seen = (await current(tx, a.id)).version;
      expect(await errorCode(tx, (sp) => sp`select public.move_task(${a.id}, 'done', null, null, ${seen}::int)`)).toBe(
        "42501",
      );
    }));
});
