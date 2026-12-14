-- =============================================================================
-- Phase 5: tasks, assignees, labels and comments
--
-- Who can do what
--   * Anyone who can see a project sees its tasks, assignees, labels and
--     comments.
--   * People who manage the project (owners, admins, its lead) create, edit
--     and delete tasks, and choose assignees and labels.
--   * Assignees can move their own tasks between statuses, nothing else.
--   * Anyone who can see a task can comment. Authors edit their own comments;
--     authors and project managers can delete them.
--   * Labels belong to the workspace: everyone sees them; owners, admins and
--     managers create, rename and delete them.
--
-- Integrity
--   * Composite foreign keys keep everything inside one workspace and project:
--     an assignee must be a member of the task's project, a label must belong
--     to the task's workspace. Removing someone from a project unassigns them.
-- =============================================================================

create type public.task_status as enum ('todo', 'in_progress', 'in_review', 'done');
create type public.task_priority as enum ('none', 'low', 'medium', 'high', 'urgent');

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

create table public.tasks (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null,
  project_id    uuid not null,
  title         text not null
                check (char_length(btrim(title)) between 1 and 200),
  description   text not null default ''
                check (char_length(description) <= 10000),
  status        public.task_status not null default 'todo',
  priority      public.task_priority not null default 'none',
  due_date      date,
  -- Order inside a status column (the Kanban board, Phase 6). Gaps between
  -- values let a task move between two others without renumbering.
  position      double precision not null default 0,
  -- Set by trigger when the status becomes done; cleared when reopened.
  completed_at  timestamptz,
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  foreign key (project_id, workspace_id)
    references public.projects (id, workspace_id) on delete cascade,
  -- Targets for the composite foreign keys below.
  unique (id, project_id),
  unique (id, workspace_id)
);

create index tasks_project_status_position_idx on public.tasks (project_id, status, position);
create index tasks_workspace_open_due_idx on public.tasks (workspace_id, due_date) where status <> 'done';

create table public.task_assignees (
  task_id     uuid not null,
  project_id  uuid not null,
  user_id     uuid not null,
  created_at  timestamptz not null default now(),
  primary key (task_id, user_id),
  foreign key (task_id, project_id)
    references public.tasks (id, project_id) on delete cascade,
  -- Only project members can be assigned; leaving the project unassigns.
  foreign key (project_id, user_id)
    references public.project_members (project_id, user_id) on delete cascade
);

create index task_assignees_user_id_idx on public.task_assignees (user_id);
create index task_assignees_project_user_idx on public.task_assignees (project_id, user_id);

create table public.task_labels (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  name          text not null
                check (char_length(btrim(name)) between 1 and 40),
  color         text not null default 'slate'
                check (color in ('violet', 'blue', 'cyan', 'green', 'amber', 'orange', 'red', 'pink', 'slate')),
  created_by    uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (id, workspace_id)
);

-- "Bug" and "bug" are the same label.
create unique index task_labels_workspace_name_idx on public.task_labels (workspace_id, lower(btrim(name)));

create table public.task_label_assignments (
  task_id       uuid not null,
  label_id      uuid not null,
  workspace_id  uuid not null,
  created_at    timestamptz not null default now(),
  primary key (task_id, label_id),
  foreign key (task_id, workspace_id)
    references public.tasks (id, workspace_id) on delete cascade,
  -- A label from another workspace can't be attached.
  foreign key (label_id, workspace_id)
    references public.task_labels (id, workspace_id) on delete cascade
);

create index task_label_assignments_label_id_idx on public.task_label_assignments (label_id);

create table public.task_comments (
  id            uuid primary key default gen_random_uuid(),
  task_id       uuid not null,
  workspace_id  uuid not null,
  author_id     uuid default auth.uid() references public.profiles (id) on delete set null,
  body          text not null
                check (char_length(btrim(body)) between 1 and 5000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  foreign key (task_id, workspace_id)
    references public.tasks (id, workspace_id) on delete cascade
);

create index task_comments_task_id_idx on public.task_comments (task_id, created_at);

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function private.set_updated_at();

create trigger task_labels_set_updated_at
  before update on public.task_labels
  for each row execute function private.set_updated_at();

create trigger task_comments_set_updated_at
  before update on public.task_comments
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- Authorization helpers
-- -----------------------------------------------------------------------------

create function private.task_project_id(p_task_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select project_id from public.tasks where id = p_task_id;
$$;

create function private.can_view_task(p_task_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.can_view_project(private.task_project_id(p_task_id)), false);
$$;

create function private.can_manage_task(p_task_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.can_manage_project(private.task_project_id(p_task_id)), false);
$$;

create function private.is_task_assignee(p_task_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.task_assignees
    where task_id = p_task_id and user_id = (select auth.uid())
  );
$$;

grant execute on function
  private.task_project_id(uuid),
  private.can_view_task(uuid),
  private.can_manage_task(uuid),
  private.is_task_assignee(uuid)
to authenticated;

-- -----------------------------------------------------------------------------
-- Triggers: completion time, and what assignees may change
-- -----------------------------------------------------------------------------

create function private.set_task_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'done' and (tg_op = 'INSERT' or old.status <> 'done') then
    new.completed_at := now();
  elsif new.status <> 'done' then
    new.completed_at := null;
  end if;
  return new;
end;
$$;

create trigger tasks_set_completed_at
  before insert or update of status on public.tasks
  for each row execute function private.set_task_completed_at();

-- RLS lets assignees update their tasks; this keeps them to status and order.
create function private.restrict_assignee_task_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Trusted code (migrations, the dashboard) has no auth.uid().
  if (select auth.uid()) is null or private.can_manage_project(old.project_id) then
    return new;
  end if;
  if new.title is distinct from old.title
     or new.description is distinct from old.description
     or new.priority is distinct from old.priority
     or new.due_date is distinct from old.due_date then
    raise exception 'Assignees can only change the status of a task'
      using errcode = '42501', hint = 'assignee_status_only';
  end if;
  return new;
end;
$$;

create trigger tasks_restrict_assignee_update
  before update on public.tasks
  for each row execute function private.restrict_assignee_task_update();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.tasks                  enable row level security;
alter table public.task_assignees         enable row level security;
alter table public.task_labels            enable row level security;
alter table public.task_label_assignments enable row level security;
alter table public.task_comments          enable row level security;

revoke all on
  public.tasks, public.task_assignees, public.task_labels,
  public.task_label_assignments, public.task_comments
from anon;

-- tasks -------------------------------------------------------------------------

create policy "People who can see a project see its tasks"
  on public.tasks for select
  to authenticated
  using (private.can_view_project(project_id));

create policy "Project managers and assignees update tasks"
  on public.tasks for update
  to authenticated
  using (private.can_manage_project(project_id) or private.is_task_assignee(id))
  with check (private.can_manage_project(project_id) or private.is_task_assignee(id));

create policy "Project managers delete tasks"
  on public.tasks for delete
  to authenticated
  using (private.can_manage_project(project_id));

-- Creating a task (with assignees, labels and a position) goes through create_task().
revoke insert, update on public.tasks from authenticated;
grant update (title, description, status, priority, due_date, position) on public.tasks to authenticated;

-- task_assignees ----------------------------------------------------------------

create policy "People who can see a project see who is assigned"
  on public.task_assignees for select
  to authenticated
  using (private.can_view_project(project_id));

create policy "Project managers assign people"
  on public.task_assignees for insert
  to authenticated
  with check (private.can_manage_project(project_id));

create policy "Project managers unassign people"
  on public.task_assignees for delete
  to authenticated
  using (private.can_manage_project(project_id));

revoke insert, update on public.task_assignees from authenticated;
grant insert (task_id, project_id, user_id) on public.task_assignees to authenticated;

-- task_labels -------------------------------------------------------------------

create policy "Workspace members see labels"
  on public.task_labels for select
  to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "Owners, admins and managers create labels"
  on public.task_labels for insert
  to authenticated
  with check (private.has_workspace_role(workspace_id, array['owner', 'admin', 'manager']::public.workspace_role[]));

create policy "Owners, admins and managers edit labels"
  on public.task_labels for update
  to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin', 'manager']::public.workspace_role[]))
  with check (private.has_workspace_role(workspace_id, array['owner', 'admin', 'manager']::public.workspace_role[]));

create policy "Owners, admins and managers delete labels"
  on public.task_labels for delete
  to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin', 'manager']::public.workspace_role[]));

revoke insert, update on public.task_labels from authenticated;
grant insert (workspace_id, name, color) on public.task_labels to authenticated;
grant update (name, color) on public.task_labels to authenticated;

-- task_label_assignments --------------------------------------------------------

create policy "People who can see a task see its labels"
  on public.task_label_assignments for select
  to authenticated
  using (private.can_view_task(task_id));

create policy "Project managers label tasks"
  on public.task_label_assignments for insert
  to authenticated
  with check (private.can_manage_task(task_id));

create policy "Project managers unlabel tasks"
  on public.task_label_assignments for delete
  to authenticated
  using (private.can_manage_task(task_id));

revoke insert, update on public.task_label_assignments from authenticated;
grant insert (task_id, label_id, workspace_id) on public.task_label_assignments to authenticated;

-- task_comments -----------------------------------------------------------------

create policy "People who can see a task read its comments"
  on public.task_comments for select
  to authenticated
  using (private.can_view_task(task_id));

create policy "People who can see a task comment as themselves"
  on public.task_comments for insert
  to authenticated
  with check (author_id = (select auth.uid()) and private.can_view_task(task_id));

create policy "Authors edit their own comments"
  on public.task_comments for update
  to authenticated
  using (author_id = (select auth.uid()) and private.can_view_task(task_id))
  with check (author_id = (select auth.uid()) and private.can_view_task(task_id));

create policy "Authors and project managers delete comments"
  on public.task_comments for delete
  to authenticated
  using (author_id = (select auth.uid()) or private.can_manage_task(task_id));

revoke insert, update on public.task_comments from authenticated;
grant insert (task_id, workspace_id, body) on public.task_comments to authenticated;
grant update (body) on public.task_comments to authenticated;

-- -----------------------------------------------------------------------------
-- RPC: create a task with its assignees and labels
-- -----------------------------------------------------------------------------

create function public.create_task(
  p_project_id    uuid,
  p_title         text,
  p_description   text,
  p_status        public.task_status,
  p_priority      public.task_priority,
  p_due_date      date,
  p_assignee_ids  uuid[],
  p_label_ids     uuid[]
)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id      uuid := (select auth.uid());
  v_workspace_id uuid;
  v_status       public.task_status := coalesce(p_status, 'todo');
  v_task         public.tasks;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  if not private.can_manage_project(p_project_id) then
    raise exception 'Only people who manage this project can create tasks'
      using errcode = '42501', hint = 'not_allowed';
  end if;

  if coalesce(cardinality(p_assignee_ids), 0) > 50 or coalesce(cardinality(p_label_ids), 0) > 50 then
    raise exception 'Too many assignees or labels' using errcode = '22023', hint = 'too_many';
  end if;

  select workspace_id into v_workspace_id from public.projects where id = p_project_id;

  insert into public.tasks (
    workspace_id, project_id, title, description, status, priority, due_date, position, created_by
  )
  values (
    v_workspace_id, p_project_id, btrim(p_title), btrim(coalesce(p_description, '')),
    v_status, coalesce(p_priority, 'none'), p_due_date,
    -- New tasks go to the bottom of their column.
    coalesce((
      select max(position) from public.tasks
      where project_id = p_project_id and status = v_status
    ), 0) + 1024,
    v_user_id
  )
  returning * into v_task;

  -- Composite foreign keys reject non-members and other workspaces' labels (23503).
  insert into public.task_assignees (task_id, project_id, user_id)
  select distinct v_task.id, p_project_id, assignee_id
  from unnest(coalesce(p_assignee_ids, '{}'::uuid[])) as assignee_id
  where assignee_id is not null;

  insert into public.task_label_assignments (task_id, label_id, workspace_id)
  select distinct v_task.id, label_id, v_workspace_id
  from unnest(coalesce(p_label_ids, '{}'::uuid[])) as label_id
  where label_id is not null;

  return v_task;
end;
$$;

revoke execute on function
  public.create_task(uuid, text, text, public.task_status, public.task_priority, date, uuid[], uuid[])
from public, anon;
grant execute on function
  public.create_task(uuid, text, text, public.task_status, public.task_priority, date, uuid[], uuid[])
to authenticated;

-- -----------------------------------------------------------------------------
-- Task counts per project (for progress). Runs as the caller, so RLS applies.
-- -----------------------------------------------------------------------------

create function public.project_task_counts(p_workspace_id uuid)
returns table (project_id uuid, total bigint, done bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select t.project_id, count(*), count(*) filter (where t.status = 'done')
  from public.tasks t
  where t.workspace_id = p_workspace_id
  group by t.project_id;
$$;

revoke execute on function public.project_task_counts(uuid) from public, anon;
grant execute on function public.project_task_counts(uuid) to authenticated;
