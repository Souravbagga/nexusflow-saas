/*
 * Row Level Security tests for tasks, assignees, labels and comments.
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

/**
 * Workspace "Acme" (owner Alice) with project "Website" led by Mia (manager).
 * Max is a project member; Zoe is in the workspace but not the project.
 */
async function setup(tx: Tx) {
  const alice = await createUser(tx, "Alice");
  const mia = await createUser(tx, "Mia");
  const max = await createUser(tx, "Max");
  const zoe = await createUser(tx, "Zoe");
  const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));
  await addMember(tx, workspace.id, mia, "manager");
  await addMember(tx, workspace.id, max, "member");
  await addMember(tx, workspace.id, zoe, "member");

  await actAs(tx, mia);
  const [project] = await tx<{ id: string }[]>`
    select id from public.create_project(${workspace.id}, 'Website', '', 'active', 'violet', null, null, ${[max]}::uuid[])
  `;
  return { alice, mia, max, zoe, workspace, project };
}

async function createTaskAs(
  tx: Tx,
  userId: string,
  projectId: string,
  title: string,
  assignees: string[] = [],
  labels: string[] = [],
) {
  await actAs(tx, userId);
  const [task] = await tx<{ id: string; position: number }[]>`
    select id, position from public.create_task(
      ${projectId}, ${title}, '', 'todo', 'medium', null, ${assignees}::uuid[], ${labels}::uuid[]
    )
  `;
  return task;
}

afterAll(async () => {
  await closeDb();
});

describe.skipIf(!sql)("RLS: tasks", () => {
  it("the project lead creates tasks, placed at the bottom of their column", () =>
    inRollback(async (tx) => {
      const { mia, max, project } = await setup(tx);
      const first = await createTaskAs(tx, mia, project.id, "Design homepage", [max]);
      const second = await createTaskAs(tx, mia, project.id, "Write copy");
      expect(second.position).toBeGreaterThan(first.position);

      const assignees = await tx`select user_id from public.task_assignees where task_id = ${first.id}`;
      expect(assignees.map((a) => a.user_id)).toEqual([max]);
    }));

  it("project members can't create tasks, directly or through the function", () =>
    inRollback(async (tx) => {
      const { max, project, workspace } = await setup(tx);
      await actAs(tx, max);
      expect(
        await errorCode(tx, (sp) =>
          sp`select public.create_task(${project.id}, 'Mine', '', 'todo', 'none', null, '{}'::uuid[], '{}'::uuid[])`,
        ),
      ).toBe("42501");
      expect(
        await errorCode(tx, (sp) =>
          sp`insert into public.tasks (workspace_id, project_id, title) values (${workspace.id}, ${project.id}, 'Mine')`,
        ),
      ).toBe("42501");
    }));

  it("only people who can see the project see its tasks", () =>
    inRollback(async (tx) => {
      const { alice, mia, max, zoe, project } = await setup(tx);
      const task = await createTaskAs(tx, mia, project.id, "Design homepage");
      await actAsAdmin(tx);
      const outsider = await createUser(tx, "Eve");

      for (const person of [alice, mia, max]) {
        await actAs(tx, person);
        expect(await tx`select 1 from public.tasks where id = ${task.id}`).toHaveLength(1);
      }
      for (const person of [zoe, outsider]) {
        await actAs(tx, person);
        expect(await tx`select 1 from public.tasks where id = ${task.id}`).toHaveLength(0);
      }
    }));

  it("assignees can change the status, and only the status", () =>
    inRollback(async (tx) => {
      const { mia, max, project } = await setup(tx);
      const task = await createTaskAs(tx, mia, project.id, "Design homepage", [max]);

      await actAs(tx, max);
      const [done] = await tx`
        update public.tasks set status = 'done' where id = ${task.id} returning status, completed_at
      `;
      expect(done.status).toBe("done");
      expect(done.completed_at).not.toBeNull();
      expect(
        await errorCode(tx, (sp) => sp`update public.tasks set title = 'Renamed' where id = ${task.id}`),
      ).toBe("42501");

      // Reopening clears the completion time.
      const [reopened] = await tx`
        update public.tasks set status = 'in_progress' where id = ${task.id} returning completed_at
      `;
      expect(reopened.completed_at).toBeNull();
    }));

  it("project members who aren't assigned can't change a task", () =>
    inRollback(async (tx) => {
      const { mia, max, project } = await setup(tx);
      const task = await createTaskAs(tx, mia, project.id, "Design homepage");

      await actAs(tx, max);
      expect(await tx`update public.tasks set status = 'done' where id = ${task.id} returning id`).toHaveLength(0);
      expect(await tx`delete from public.tasks where id = ${task.id} returning id`).toHaveLength(0);
    }));

  it("only project members can be assigned, and leaving the project unassigns", () =>
    inRollback(async (tx) => {
      const { mia, max, zoe, project } = await setup(tx);
      const task = await createTaskAs(tx, mia, project.id, "Design homepage", [max]);

      await actAs(tx, mia);
      expect(
        await errorCode(tx, (sp) =>
          sp`insert into public.task_assignees (task_id, project_id, user_id) values (${task.id}, ${project.id}, ${zoe})`,
        ),
      ).toBe("23503");

      await tx`delete from public.project_members where project_id = ${project.id} and user_id = ${max}`;
      expect(await tx`select 1 from public.task_assignees where task_id = ${task.id}`).toHaveLength(0);
    }));

  it("task counts follow what the caller can see", () =>
    inRollback(async (tx) => {
      const { mia, zoe, project, workspace } = await setup(tx);
      const task = await createTaskAs(tx, mia, project.id, "One");
      await createTaskAs(tx, mia, project.id, "Two");
      await tx`update public.tasks set status = 'done' where id = ${task.id}`;

      const [counts] = await tx`select total, done from public.project_task_counts(${workspace.id})`;
      expect(Number(counts.total)).toBe(2);
      expect(Number(counts.done)).toBe(1);

      await actAs(tx, zoe);
      expect(await tx`select * from public.project_task_counts(${workspace.id})`).toHaveLength(0);
    }));
});

describe.skipIf(!sql)("RLS: labels", () => {
  it("managers create labels; members can't; names are unique per workspace", () =>
    inRollback(async (tx) => {
      const { mia, max, workspace } = await setup(tx);

      await actAs(tx, max);
      expect(
        await errorCode(tx, (sp) => sp`insert into public.task_labels (workspace_id, name) values (${workspace.id}, 'Bug')`),
      ).toBe("42501");

      await actAs(tx, mia);
      await tx`insert into public.task_labels (workspace_id, name, color) values (${workspace.id}, 'Bug', 'red')`;
      expect(
        await errorCode(tx, (sp) => sp`insert into public.task_labels (workspace_id, name) values (${workspace.id}, ' bug ')`),
      ).toBe("23505");

      await actAs(tx, max);
      expect(await tx`select name from public.task_labels where workspace_id = ${workspace.id}`).toHaveLength(1);
    }));

  it("labels from another workspace can't be attached", () =>
    inRollback(async (tx) => {
      const { alice, mia, project } = await setup(tx);
      const other = await createWorkspaceAs(tx, alice, "Other", uniqueSlug("other"));
      await actAs(tx, alice);
      const [foreign] = await tx`insert into public.task_labels (workspace_id, name) values (${other.id}, 'Foreign') returning id`;

      await actAs(tx, mia);
      expect(
        await errorCode(tx, (sp) =>
          sp`select public.create_task(${project.id}, 'Task', '', 'todo', 'none', null, '{}'::uuid[], ${[foreign.id]}::uuid[])`,
        ),
      ).toBe("23503");
    }));
});

describe.skipIf(!sql)("RLS: comments", () => {
  it("project members comment as themselves and edit only their own comments", () =>
    inRollback(async (tx) => {
      const { mia, max, zoe, project, workspace } = await setup(tx);
      const task = await createTaskAs(tx, mia, project.id, "Design homepage");

      await actAs(tx, max);
      const [comment] = await tx`
        insert into public.task_comments (task_id, workspace_id, body) values (${task.id}, ${workspace.id}, 'On it')
        returning id, author_id
      `;
      expect(comment.author_id).toBe(max);
      // No posting as someone else.
      expect(
        await errorCode(tx, (sp) =>
          sp`insert into public.task_comments (task_id, workspace_id, author_id, body) values (${task.id}, ${workspace.id}, ${mia}, 'Fake')`,
        ),
      ).toBe("42501");

      await actAs(tx, mia);
      expect(
        await tx`update public.task_comments set body = 'Edited by Mia' where id = ${comment.id} returning id`,
      ).toHaveLength(0);

      // Someone outside the project can't read or post.
      await actAs(tx, zoe);
      expect(await tx`select 1 from public.task_comments where task_id = ${task.id}`).toHaveLength(0);
      expect(
        await errorCode(tx, (sp) =>
          sp`insert into public.task_comments (task_id, workspace_id, body) values (${task.id}, ${workspace.id}, 'Hi')`,
        ),
      ).toBe("42501");
    }));

  it("project managers can delete anyone's comment; members only their own", () =>
    inRollback(async (tx) => {
      const { mia, max, project, workspace } = await setup(tx);
      const task = await createTaskAs(tx, mia, project.id, "Design homepage");

      await actAs(tx, mia);
      const [byMia] = await tx`
        insert into public.task_comments (task_id, workspace_id, body) values (${task.id}, ${workspace.id}, 'Lead note')
        returning id
      `;
      await actAs(tx, max);
      const [byMax] = await tx`
        insert into public.task_comments (task_id, workspace_id, body) values (${task.id}, ${workspace.id}, 'Member note')
        returning id
      `;
      expect(await tx`delete from public.task_comments where id = ${byMia.id} returning id`).toHaveLength(0);

      await actAs(tx, mia);
      expect(await tx`delete from public.task_comments where id = ${byMax.id} returning id`).toHaveLength(1);
      await actAsAdmin(tx);
    }));
});
