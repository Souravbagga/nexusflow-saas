-- =============================================================================
-- Phase 6: moving tasks on the Kanban board
--
-- move_task() changes a task's status and its place in the column in one
-- step. It checks that the caller may move the task (project managers, or
-- the task's assignees), places it between the given neighbours, and refuses
-- the move if the task changed since the caller loaded it, so a stale board
-- can't silently overwrite someone else's newer change.
-- =============================================================================

-- Positions are floats with gaps. When a gap gets too small to split,
-- renumber the column 1024, 2048, … keeping its order.
create function private.rebalance_task_column(p_project_id uuid, p_status public.task_status)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.tasks t
  set position = ordered.rn * 1024
  from (
    select id, row_number() over (order by position, created_at, id) as rn
    from public.tasks
    where project_id = p_project_id and status = p_status
  ) ordered
  where t.id = ordered.id;
$$;

create function public.move_task(
  p_task_id              uuid,
  p_status               public.task_status,
  -- The task that will be directly above / below it. Null at an end.
  p_after_task_id        uuid,
  p_before_task_id       uuid,
  -- The task's updated_at as the caller last saw it.
  p_expected_updated_at  timestamptz
)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task    public.tasks;
  v_above   double precision;
  v_below   double precision;
  v_position double precision;
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  -- Lock the row so two moves of the same task can't interleave.
  select * into v_task from public.tasks where id = p_task_id for update;

  if not found or not private.can_view_project(v_task.project_id) then
    raise exception 'Task not found' using errcode = 'P0002', hint = 'not_found';
  end if;

  if not (private.can_manage_project(v_task.project_id) or private.is_task_assignee(v_task.id)) then
    raise exception 'Only project managers and assignees can move this task'
      using errcode = '42501', hint = 'not_allowed';
  end if;

  if exists (select 1 from public.projects where id = v_task.project_id and archived_at is not null) then
    raise exception 'The project is archived' using errcode = '42501', hint = 'archived';
  end if;

  if p_expected_updated_at is null or v_task.updated_at <> p_expected_updated_at then
    raise exception 'The task changed since it was loaded'
      using errcode = '40001', hint = 'stale';
  end if;

  for attempt in 1..2 loop
    v_above := null;
    v_below := null;

    if p_after_task_id is not null then
      select position into v_above from public.tasks
      where id = p_after_task_id and project_id = v_task.project_id and status = p_status and id <> p_task_id;
      if not found then
        raise exception 'Neighbour is not in that column' using errcode = '22023', hint = 'bad_neighbour';
      end if;
    end if;

    if p_before_task_id is not null then
      select position into v_below from public.tasks
      where id = p_before_task_id and project_id = v_task.project_id and status = p_status and id <> p_task_id;
      if not found then
        raise exception 'Neighbour is not in that column' using errcode = '22023', hint = 'bad_neighbour';
      end if;
    end if;

    if v_above is not null and v_below is not null and v_above >= v_below then
      raise exception 'Neighbours are out of order' using errcode = '22023', hint = 'bad_neighbour';
    end if;

    v_position := case
      when v_above is null and v_below is null then
        coalesce((select max(position) from public.tasks
                  where project_id = v_task.project_id and status = p_status and id <> p_task_id), 0) + 1024
      when v_below is null then v_above + 1024
      when v_above is null then v_below - 1024
      else (v_above + v_below) / 2
    end;

    -- Enough room between the neighbours: done.
    exit when v_above is null or v_below is null
           or (v_position > v_above and v_position < v_below and v_below - v_above > 1e-6);

    -- Otherwise spread the column out and try once more.
    perform private.rebalance_task_column(v_task.project_id, p_status);
    if attempt = 2 then
      raise exception 'Could not place the task' using errcode = 'P0001', hint = 'no_room';
    end if;
  end loop;

  update public.tasks
  set status = p_status, position = v_position
  where id = p_task_id
  returning * into v_task;

  return v_task;
end;
$$;

revoke execute on function public.move_task(uuid, public.task_status, uuid, uuid, timestamptz) from public, anon;
grant execute on function public.move_task(uuid, public.task_status, uuid, uuid, timestamptz) to authenticated;
revoke execute on function private.rebalance_task_column(uuid, public.task_status) from public, anon, authenticated;
