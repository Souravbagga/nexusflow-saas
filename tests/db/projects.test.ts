/*
 * Row Level Security tests for projects and project members.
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

async function createProjectAs(tx: Tx, userId: string, workspaceId: string, name: string, memberIds: string[] = []) {
  await actAs(tx, userId);
  const [project] = await tx<{ id: string }[]>`
    select id from public.create_project(
      ${workspaceId}, ${name}, '', 'active', 'violet', null, null, ${memberIds}::uuid[]
    )
  `;
  return project;
}

/** Owner Alice, plus Mia (manager), Max (member) and Ana (admin) in one workspace. */
async function team(tx: Tx) {
  const alice = await createUser(tx, "Alice");
  const mia = await createUser(tx, "Mia");
  const max = await createUser(tx, "Max");
  const ana = await createUser(tx, "Ana");
  const workspace = await createWorkspaceAs(tx, alice, "Acme", uniqueSlug("acme"));
  await addMember(tx, workspace.id, mia, "manager");
  await addMember(tx, workspace.id, max, "member");
  await addMember(tx, workspace.id, ana, "admin");
  return { alice, mia, max, ana, workspace };
}

describe.skipIf(!sql)("RLS: projects", () => {
  afterAll(closeDb);

  it("managers create projects and become the lead; members are added", () =>
    inRollback(async (tx) => {
      const { mia, max, workspace } = await team(tx);
      const project = await createProjectAs(tx, mia, workspace.id, "Website", [max]);

      const members = await tx<{ user_id: string; role: string }[]>`
        select user_id, role from public.project_members where project_id = ${project.id} order by role
      `;
      expect(members).toEqual([
        { user_id: mia, role: "lead" },
        { user_id: max, role: "member" },
      ]);
    }));

  it("plain members can't create projects", () =>
    inRollback(async (tx) => {
      const { max, workspace } = await team(tx);
      await actAs(tx, max);
      expect(
        await errorCode(tx, (sp) =>
          sp`select public.create_project(${workspace.id}, 'Mine', '', 'active', 'violet', null, null, '{}'::uuid[])`,
        ),
      ).toBe("42501");
      // And never directly, around the function.
      expect(
        await errorCode(tx, (sp) => sp`insert into public.projects (workspace_id, name) values (${workspace.id}, 'Mine')`),
      ).toBe("42501");
    }));

  it("members see only their projects; owners and admins see all", () =>
    inRollback(async (tx) => {
      const { alice, mia, max, ana, workspace } = await team(tx);
      const shared = await createProjectAs(tx, mia, workspace.id, "Shared", [max]);
      await createProjectAs(tx, mia, workspace.id, "Private");

      await actAs(tx, max);
      const seenByMax = await tx`select id from public.projects where workspace_id = ${workspace.id}`;
      expect(seenByMax.map((p) => p.id)).toEqual([shared.id]);

      for (const person of [alice, ana]) {
        await actAs(tx, person);
        expect(await tx`select 1 from public.projects where workspace_id = ${workspace.id}`).toHaveLength(2);
      }
    }));

  it("people outside the workspace can't see or join a project", () =>
    inRollback(async (tx) => {
      const { mia, workspace } = await team(tx);
      const outsider = await createUser(tx, "Eve");
      const project = await createProjectAs(tx, mia, workspace.id, "Website");

      await actAs(tx, outsider);
      expect(await tx`select 1 from public.projects where id = ${project.id}`).toHaveLength(0);
      expect(await tx`select 1 from public.project_members where project_id = ${project.id}`).toHaveLength(0);
      expect(
        await errorCode(tx, (sp) =>
          sp`insert into public.project_members (project_id, workspace_id, user_id) values (${project.id}, ${workspace.id}, ${outsider})`,
        ),
      ).toBe("42501");

      // Even a project manager can't add someone who isn't in the workspace.
      await actAs(tx, mia);
      expect(
        await errorCode(tx, (sp) =>
          sp`insert into public.project_members (project_id, workspace_id, user_id) values (${project.id}, ${workspace.id}, ${outsider})`,
        ),
      ).toBe("23503");
    }));

  it("the lead can edit and archive; a project member can't", () =>
    inRollback(async (tx) => {
      const { mia, max, workspace } = await team(tx);
      const project = await createProjectAs(tx, mia, workspace.id, "Website", [max]);

      await actAs(tx, max);
      expect(await tx`update public.projects set name = 'Hacked' where id = ${project.id} returning id`).toHaveLength(0);
      expect(await tx`delete from public.projects where id = ${project.id} returning id`).toHaveLength(0);

      await actAs(tx, mia);
      const [updated] = await tx`
        update public.projects set name = 'Website v2', archived_at = now() where id = ${project.id}
        returning name, archived_at
      `;
      expect(updated.name).toBe("Website v2");
      expect(updated.archived_at).not.toBeNull();
    }));

  it("a project can't be moved to another workspace", () =>
    inRollback(async (tx) => {
      const { alice, mia, workspace } = await team(tx);
      const other = await createWorkspaceAs(tx, alice, "Other", uniqueSlug("other"));
      const project = await createProjectAs(tx, mia, workspace.id, "Website");

      await actAs(tx, alice);
      expect(
        await errorCode(tx, (sp) => sp`update public.projects set workspace_id = ${other.id} where id = ${project.id}`),
      ).toBe("42501");
    }));

  it("only owners, admins and managers can lead a project", () =>
    inRollback(async (tx) => {
      const { alice, max, workspace } = await team(tx);
      const project = await createProjectAs(tx, alice, workspace.id, "Website", [max]);

      await actAs(tx, alice);
      expect(
        await errorCode(tx, (sp) =>
          sp`update public.project_members set role = 'lead' where project_id = ${project.id} and user_id = ${max}`,
        ),
      ).toBe("P0001");
    }));

  it("a lead demoted to member loses management rights", () =>
    inRollback(async (tx) => {
      const { mia, workspace } = await team(tx);
      const project = await createProjectAs(tx, mia, workspace.id, "Website");

      await actAsAdmin(tx);
      await tx`update public.workspace_members set role = 'member' where workspace_id = ${workspace.id} and user_id = ${mia}`;

      await actAs(tx, mia);
      expect(await tx`select 1 from public.projects where id = ${project.id}`).toHaveLength(1);
      expect(await tx`update public.projects set name = 'Nope' where id = ${project.id} returning id`).toHaveLength(0);
    }));

  it("members can leave a project but not remove others", () =>
    inRollback(async (tx) => {
      const { mia, max, ana, workspace } = await team(tx);
      const project = await createProjectAs(tx, mia, workspace.id, "Website", [max]);
      await actAs(tx, mia);
      await tx`insert into public.project_members (project_id, workspace_id, user_id) values (${project.id}, ${workspace.id}, ${ana})`;

      await actAs(tx, max);
      expect(
        await tx`delete from public.project_members where project_id = ${project.id} and user_id = ${ana} returning id`,
      ).toHaveLength(0);
      expect(
        await tx`delete from public.project_members where project_id = ${project.id} and user_id = ${max} returning id`,
      ).toHaveLength(1);
    }));

  it("leaving the workspace removes you from its projects", () =>
    inRollback(async (tx) => {
      const { mia, max, workspace } = await team(tx);
      const project = await createProjectAs(tx, mia, workspace.id, "Website", [max]);

      await actAsAdmin(tx);
      await tx`delete from public.workspace_members where workspace_id = ${workspace.id} and user_id = ${max}`;
      expect(
        await tx`select 1 from public.project_members where project_id = ${project.id} and user_id = ${max}`,
      ).toHaveLength(0);
    }));

  it("validates names and date order", () =>
    inRollback(async (tx) => {
      const { alice, workspace } = await team(tx);
      await actAs(tx, alice);
      expect(
        await errorCode(tx, (sp) =>
          sp`select public.create_project(${workspace.id}, 'x', '', 'active', 'violet', null, null, '{}'::uuid[])`,
        ),
      ).toBe("23514");
      expect(
        await errorCode(tx, (sp) =>
          sp`select public.create_project(${workspace.id}, 'Launch', '', 'active', 'violet', '2027-02-01', '2027-01-01', '{}'::uuid[])`,
        ),
      ).toBe("23514");
      expect(
        await errorCode(tx, (sp) =>
          sp`select public.create_project(${workspace.id}, 'Launch', '', 'active', 'url(evil)', null, null, '{}'::uuid[])`,
        ),
      ).toBe("23514");
    }));
});
