-- =============================================================================
-- Phase 4: projects and project membership
--
-- Who can do what
--   * Workspace owners and admins see and manage every project.
--   * Managers create projects. The creator becomes the project's lead, and a
--     lead manages that project: details, archive, delete and its members.
--   * Everyone else sees only the projects they are a member of.
--   * Only owners, admins and managers can be a project lead, so a plain
--     member can never gain management rights through a project.
--
-- Integrity
--   * project_members carries workspace_id and two composite foreign keys:
--     the project must be in that workspace, and the person must be a member
--     of it. Removing someone from a workspace removes them from its projects.
-- =============================================================================

create type public.project_status as enum ('planned', 'active', 'on_hold', 'completed');
create type public.project_role as enum ('lead', 'member');

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

create table public.projects (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  name          text not null
                check (char_length(btrim(name)) between 2 and 80),
  description   text not null default ''
                check (char_length(description) <= 2000),
  status        public.project_status not null default 'active',
  -- A key from the app's fixed palette, never a raw CSS value.
  color         text not null default 'violet'
                check (color in ('violet', 'blue', 'cyan', 'green', 'amber', 'orange', 'red', 'pink', 'slate')),
  start_date    date,
  due_date      date,
  -- Archived projects are hidden from the default list but keep their data.
  archived_at   timestamptz,
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint projects_dates_in_order check (due_date is null or start_date is null or due_date >= start_date),
  -- Target of project_members' composite foreign key.
  unique (id, workspace_id)
);

create index projects_workspace_id_idx on public.projects (workspace_id, archived_at, updated_at desc);

create table public.project_members (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null,
  workspace_id  uuid not null,
  user_id       uuid not null,
  role          public.project_role not null default 'member',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (project_id, user_id),
  foreign key (project_id, workspace_id)
    references public.projects (id, workspace_id) on delete cascade,
  foreign key (workspace_id, user_id)
    references public.workspace_members (workspace_id, user_id) on delete cascade
);

create index project_members_user_id_idx on public.project_members (user_id);
create index project_members_workspace_user_idx on public.project_members (workspace_id, user_id);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function private.set_updated_at();

create trigger project_members_set_updated_at
  before update on public.project_members
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- Authorization helpers
-- -----------------------------------------------------------------------------

create function private.project_role(p_project_id uuid)
returns public.project_role
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.project_members
  where project_id = p_project_id
    and user_id = (select auth.uid());
$$;

create function private.can_view_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and (
        private.has_workspace_role(p.workspace_id, array['owner', 'admin']::public.workspace_role[])
        or private.project_role(p.id) is not null
      )
  );
$$;

-- Owners and admins manage every project; a lead manages their own, as long
-- as they still hold a managing role in the workspace.
create function private.can_manage_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.projects p
    where p.id = p_project_id
      and (
        private.has_workspace_role(p.workspace_id, array['owner', 'admin']::public.workspace_role[])
        or (
          private.project_role(p.id) = 'lead'
          and private.has_workspace_role(p.workspace_id, array['manager']::public.workspace_role[])
        )
      )
  );
$$;

grant execute on function
  private.project_role(uuid),
  private.can_view_project(uuid),
  private.can_manage_project(uuid)
to authenticated;

-- -----------------------------------------------------------------------------
-- Invariant: only owners, admins and managers lead projects
-- -----------------------------------------------------------------------------

create function private.check_project_lead()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role = 'lead' and not exists (
    select 1
    from public.workspace_members
    where workspace_id = new.workspace_id
      and user_id = new.user_id
      and role in ('owner', 'admin', 'manager')
  ) then
    raise exception 'Only owners, admins and managers can lead a project'
      using errcode = 'P0001', hint = 'lead_requires_manager';
  end if;
  return new;
end;
$$;

create trigger project_members_check_lead
  before insert or update of role on public.project_members
  for each row execute function private.check_project_lead();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.projects        enable row level security;
alter table public.project_members enable row level security;

revoke all on public.projects, public.project_members from anon;

-- projects ----------------------------------------------------------------------

create policy "Members see projects they can access"
  on public.projects for select
  to authenticated
  using (
    private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[])
    or private.project_role(id) is not null
  );

create policy "Managers of a project update it"
  on public.projects for update
  to authenticated
  using (private.can_manage_project(id))
  with check (private.can_manage_project(id));

create policy "Managers of a project delete it"
  on public.projects for delete
  to authenticated
  using (private.can_manage_project(id));

-- Creating a project must also add its lead, atomically: create_project().
revoke insert, update on public.projects from authenticated;
grant update (name, description, status, color, start_date, due_date, archived_at)
  on public.projects to authenticated;

-- project_members ---------------------------------------------------------------

create policy "People who can see a project see its members"
  on public.project_members for select
  to authenticated
  using (private.can_view_project(project_id));

create policy "Project managers add members"
  on public.project_members for insert
  to authenticated
  with check (private.can_manage_project(project_id));

create policy "Project managers change member roles"
  on public.project_members for update
  to authenticated
  using (private.can_manage_project(project_id))
  with check (private.can_manage_project(project_id));

create policy "Project managers remove members, and anyone can leave"
  on public.project_members for delete
  to authenticated
  using (private.can_manage_project(project_id) or user_id = (select auth.uid()));

revoke insert, update on public.project_members from authenticated;
grant insert (project_id, workspace_id, user_id, role) on public.project_members to authenticated;
grant update (role) on public.project_members to authenticated;

-- -----------------------------------------------------------------------------
-- RPC: create a project with its lead and first members
-- -----------------------------------------------------------------------------

create function public.create_project(
  p_workspace_id uuid,
  p_name         text,
  p_description  text,
  p_status       public.project_status,
  p_color        text,
  p_start_date   date,
  p_due_date     date,
  p_member_ids   uuid[]
)
returns public.projects
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_project public.projects;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  if not private.has_workspace_role(
    p_workspace_id, array['owner', 'admin', 'manager']::public.workspace_role[]
  ) then
    raise exception 'Only owners, admins and managers can create projects'
      using errcode = '42501', hint = 'not_allowed';
  end if;

  if coalesce(cardinality(p_member_ids), 0) > 100 then
    raise exception 'Too many members' using errcode = '22023', hint = 'too_many_members';
  end if;

  -- CHECK constraints validate the fields.
  insert into public.projects (
    workspace_id, name, description, status, color, start_date, due_date, created_by
  )
  values (
    p_workspace_id, btrim(p_name), btrim(coalesce(p_description, '')),
    coalesce(p_status, 'active'), coalesce(p_color, 'violet'),
    p_start_date, p_due_date, v_user_id
  )
  returning * into v_project;

  insert into public.project_members (project_id, workspace_id, user_id, role)
  values (v_project.id, p_workspace_id, v_user_id, 'lead');

  -- The composite foreign key rejects anyone outside the workspace (23503).
  insert into public.project_members (project_id, workspace_id, user_id, role)
  select distinct v_project.id, p_workspace_id, member_id, 'member'::public.project_role
  from unnest(coalesce(p_member_ids, '{}'::uuid[])) as member_id
  where member_id is not null and member_id <> v_user_id;

  return v_project;
end;
$$;

revoke execute on function
  public.create_project(uuid, text, text, public.project_status, text, date, date, uuid[])
from public, anon;
grant execute on function
  public.create_project(uuid, text, text, public.project_status, text, date, date, uuid[])
to authenticated;
