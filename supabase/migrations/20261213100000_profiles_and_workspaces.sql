-- =============================================================================
-- Phase 3: profiles, workspaces and workspace membership
--
-- Security model
--   * Every table has Row Level Security (RLS) enabled. With RLS on and no
--     matching policy, a query sees nothing, so access is opt-in per policy.
--   * Roles live in public.workspace_members, written only by trusted SQL
--     functions. They never come from user-editable auth metadata.
--   * Membership checks are SECURITY DEFINER helpers in a `private` schema.
--     That schema is not exposed by the Data API, and the helpers avoid RLS
--     recursion (a policy on workspace_members reading workspace_members).
--   * The `anon` role (signed-out visitors) gets no table access at all.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Shared pieces
-- -----------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create type public.workspace_role as enum ('owner', 'admin', 'manager', 'member');

comment on type public.workspace_role is
  'owner: full control incl. deletion. admin: manage workspace and members. '
  'manager: manage assigned projects. member: work on accessible projects.';

-- Keeps updated_at honest without relying on the application.
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Tables
-- -----------------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default ''
              check (char_length(full_name) <= 80),
  avatar_url  text check (avatar_url is null or char_length(avatar_url) <= 2048),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

comment on table public.profiles is
  'Public-facing user data, one row per auth.users row (created by trigger).';

create table public.workspaces (
  id          uuid primary key default gen_random_uuid(),
  name        text not null
              check (char_length(btrim(name)) between 2 and 60),
  -- Used in URLs: /w/<slug>. Lowercase letters, digits, single hyphens.
  slug        text not null unique
              check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.workspace_members (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references public.workspaces (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  role          public.workspace_role not null default 'member',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- "Which workspaces am I in?" is the hottest query in the app.
-- (workspace_id, user_id) is already covered by the unique constraint.
create index workspace_members_user_id_idx on public.workspace_members (user_id);

-- Remembers where to send the user after sign-in.
alter table public.profiles
  add column last_workspace_id uuid references public.workspaces (id) on delete set null;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row execute function private.set_updated_at();

create trigger workspace_members_set_updated_at
  before update on public.workspace_members
  for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- Profiles follow auth.users
-- -----------------------------------------------------------------------------

-- Runs inside Supabase Auth's sign-up transaction. If it fails, sign-up
-- fails, so it only does work that cannot fail on valid input.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    -- Sign-up metadata is user-supplied: trim and cap it, use it for display only.
    left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.handle_user_email_change();

-- -----------------------------------------------------------------------------
-- Authorization helpers
-- -----------------------------------------------------------------------------

-- The caller's role in a workspace, or null if they are not a member.
create function private.workspace_role(p_workspace_id uuid)
returns public.workspace_role
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.workspace_members
  where workspace_id = p_workspace_id
    and user_id = (select auth.uid());
$$;

create function private.is_workspace_member(p_workspace_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.workspace_role(p_workspace_id) is not null;
$$;

create function private.has_workspace_role(
  p_workspace_id uuid,
  p_roles public.workspace_role[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(private.workspace_role(p_workspace_id) = any (p_roles), false);
$$;

-- True when the caller and p_user_id belong to at least one common workspace.
create function private.shares_workspace_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members mine
    join public.workspace_members theirs using (workspace_id)
    where mine.user_id = (select auth.uid())
      and theirs.user_id = p_user_id
  );
$$;

-- Policies run as `authenticated`, which needs to call these helpers.
grant usage on schema private to authenticated;
grant execute on function
  private.workspace_role(uuid),
  private.is_workspace_member(uuid),
  private.has_workspace_role(uuid, public.workspace_role[]),
  private.shares_workspace_with(uuid)
to authenticated;

-- -----------------------------------------------------------------------------
-- Invariant: every workspace keeps at least one owner
-- -----------------------------------------------------------------------------

create function private.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role <> 'owner' then
    return coalesce(new, old);
  end if;
  if tg_op = 'UPDATE' and new.role = 'owner' then
    return new;
  end if;

  -- Deleting the whole workspace (or the user's account) cascades here
  -- after the parent row is gone. That is allowed.
  if not exists (select 1 from public.workspaces where id = old.workspace_id)
     or not exists (select 1 from public.profiles where id = old.user_id) then
    return coalesce(new, old);
  end if;

  if not exists (
    select 1
    from public.workspace_members
    where workspace_id = old.workspace_id
      and role = 'owner'
      and id <> old.id
  ) then
    raise exception 'A workspace must keep at least one owner'
      using errcode = 'P0001', hint = 'last_owner';
  end if;

  return coalesce(new, old);
end;
$$;

create trigger workspace_members_protect_last_owner
  before update of role or delete on public.workspace_members
  for each row execute function private.protect_last_owner();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.profiles          enable row level security;
alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;

-- Signed-out visitors never read these tables.
revoke all on public.profiles, public.workspaces, public.workspace_members from anon;

-- profiles --------------------------------------------------------------------

create policy "Users see themselves and their teammates"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or private.shares_workspace_with(id));

create policy "Users update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (
    id = (select auth.uid())
    and (last_workspace_id is null or private.is_workspace_member(last_workspace_id))
  );

-- Only these columns are user-editable. email follows auth.users via trigger.
revoke insert, update, delete on public.profiles from authenticated;
grant update (full_name, avatar_url, last_workspace_id) on public.profiles to authenticated;

-- workspaces ------------------------------------------------------------------

create policy "Members see their workspaces"
  on public.workspaces for select
  to authenticated
  using (private.is_workspace_member(id));

create policy "Owners and admins update workspace details"
  on public.workspaces for update
  to authenticated
  using (private.has_workspace_role(id, array['owner', 'admin']::public.workspace_role[]))
  with check (private.has_workspace_role(id, array['owner', 'admin']::public.workspace_role[]));

create policy "Only owners delete a workspace"
  on public.workspaces for delete
  to authenticated
  using (private.has_workspace_role(id, array['owner']::public.workspace_role[]));

-- Creating a workspace must also create the owner membership, atomically, so
-- it goes through public.create_workspace() instead of a direct INSERT.
revoke insert on public.workspaces from authenticated;
revoke update on public.workspaces from authenticated;
grant update (name, slug) on public.workspaces to authenticated;

-- workspace_members -----------------------------------------------------------

create policy "Members see who else is in their workspaces"
  on public.workspace_members for select
  to authenticated
  using (private.is_workspace_member(workspace_id));

-- Adding, re-roling and removing members arrives with invitations (Phase 7).
-- Until then, only trusted functions write this table.
revoke insert, update, delete on public.workspace_members from authenticated;

-- -----------------------------------------------------------------------------
-- RPC: create a workspace
-- -----------------------------------------------------------------------------

create function public.create_workspace(p_name text, p_slug text)
returns public.workspaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id   uuid := (select auth.uid());
  v_workspace public.workspaces;
begin
  if v_user_id is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- Abuse guard: a person can own a limited number of workspaces.
  if (
    select count(*)
    from public.workspace_members
    where user_id = v_user_id and role = 'owner'
  ) >= 10 then
    raise exception 'Workspace limit reached'
      using errcode = 'P0001', hint = 'workspace_limit';
  end if;

  -- Table CHECK constraints validate name and slug; a taken slug raises
  -- unique_violation (23505), which the app turns into a field error.
  insert into public.workspaces (name, slug, created_by)
  values (btrim(p_name), lower(btrim(p_slug)), v_user_id)
  returning * into v_workspace;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (v_workspace.id, v_user_id, 'owner');

  update public.profiles
  set last_workspace_id = v_workspace.id
  where id = v_user_id;

  return v_workspace;
end;
$$;

revoke execute on function public.create_workspace(text, text) from public, anon;
grant execute on function public.create_workspace(text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Backfill: accounts created before this migration (Phase 2 sign-ups)
-- -----------------------------------------------------------------------------

insert into public.profiles (id, email, full_name)
select
  u.id,
  coalesce(u.email, ''),
  left(btrim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), 80)
from auth.users u
on conflict (id) do nothing;
