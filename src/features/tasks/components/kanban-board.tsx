"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useId, useMemo, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { AvatarStack } from "@/components/shared/person-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { workspaceHref } from "@/config/navigation";
import type { Person } from "@/features/projects/types";
import { displayName } from "@/lib/format/display-name";
import { cn } from "@/lib/utils";
import { moveTask } from "../actions";
import { priorityMeta, statusMeta, taskPriorities, taskStatuses, type TaskPriority, type TaskStatus } from "../constants";
import type { Label, Task } from "../types";
import { CreateTaskDialog } from "./create-task-dialog";
import { LabelChip } from "./label-chip";
import { TaskDueDate } from "./task-due-date";
import { TaskPriorityIcon, TaskStatusIcon } from "./task-icons";

/** A task on the board; `pending` while its move is being saved. */
type BoardTask = Task & { pending?: boolean };
type Columns = Record<TaskStatus, string[]>;
type SortMode = "manual" | "priority" | "due";
type Move = { id: string; status: TaskStatus; position: number };

const ANY = "any";
const GAP = 1024;
const columnId = (status: TaskStatus) => `column:${status}`;

type KanbanBoardProps = {
  tasks: Task[];
  members: Person[];
  labels: Label[];
  currentUserId: string;
  projectId: string;
  projectName: string;
  workspaceSlug: string;
  /** Lead, admin or owner: may add tasks and move any of them. */
  canManage: boolean;
  archived: boolean;
  /** Set when the user may create new labels. */
  labelWorkspaceId?: string;
};

export function KanbanBoard(props: KanbanBoardProps) {
  const { members, labels, currentUserId, canManage, archived } = props;
  const router = useRouter();
  const dndId = useId();
  const [, startTransition] = useTransition();

  // Moves show at once and stay until the server answers; a failed move
  // falls back to the server's tasks on its own.
  const [tasks, applyMove] = useOptimistic<BoardTask[], Move>(props.tasks, (current, move) =>
    current.map((task) =>
      task.id === move.id ? { ...task, status: move.status, position: move.position, pending: true } : task,
    ),
  );

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const [assignee, setAssignee] = useState(ANY);
  const [priority, setPriority] = useState(ANY);
  const [label, setLabel] = useState(ANY);
  const [sort, setSort] = useState<SortMode>("manual");
  const filtering = deferredQuery !== "" || assignee !== ANY || priority !== ANY || label !== ANY;

  const peopleById = useMemo(() => new Map(members.map((person) => [person.id, person])), [members]);
  const labelsById = useMemo(() => new Map(labels.map((item) => [item.id, item])), [labels]);
  const tasksById = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks]);

  /** Every task per column in saved order: the source of truth for neighbours. */
  const fullColumns = useMemo(() => {
    const columns = emptyColumns();
    for (const task of [...tasks].sort((a, b) => a.position - b.position)) columns[task.status].push(task.id);
    return columns;
  }, [tasks]);

  /** What the filters and sort let through. */
  const visibleColumns = useMemo(() => {
    const matches = (task: BoardTask) =>
      (deferredQuery === "" || task.title.toLowerCase().includes(deferredQuery)) &&
      (assignee === ANY ||
        (assignee === "none" ? task.assigneeIds.length === 0 : task.assigneeIds.includes(assignee))) &&
      (priority === ANY || task.priority === priority) &&
      (label === ANY || task.labelIds.includes(label));
    const columns = emptyColumns();
    for (const status of taskStatuses) {
      const list = fullColumns[status].map((id) => tasksById.get(id)!).filter(matches);
      if (sort === "priority") list.sort(byPriority);
      if (sort === "due") list.sort(byDueDate);
      columns[status] = list.map((task) => task.id);
    }
    return columns;
  }, [fullColumns, tasksById, deferredQuery, assignee, priority, label, sort]);

  // While dragging, the board shows this copy so cards can hop between columns.
  const [dragColumns, setDragColumns] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const columns = dragColumns ?? visibleColumns;
  const activeTask = activeId ? tasksById.get(activeId) : undefined;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: boardKeyboardCoordinates,
      // Enter is left to the task link inside the card.
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    }),
  );

  function canMove(task: BoardTask) {
    return !archived && sort === "manual" && !task.pending && (canManage || task.assigneeIds.includes(currentUserId));
  }

  function containerOf(id: UniqueIdentifier, from: Columns): TaskStatus | undefined {
    const key = String(id);
    if (key.startsWith("column:")) return key.slice("column:".length) as TaskStatus;
    return taskStatuses.find((status) => from[status].includes(key));
  }

  function handleDragStart({ active }: DragStartEvent) {
    setActiveId(String(active.id));
    setDragColumns(visibleColumns);
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over || !dragColumns) return;
    const from = containerOf(active.id, dragColumns);
    const to = containerOf(over.id, dragColumns);
    if (!from || !to || from === to) return;

    setDragColumns((current) => {
      if (!current) return current;
      const target = current[to];
      const overIndex = target.indexOf(String(over.id));
      let index = target.length;
      if (overIndex >= 0) {
        const below =
          active.rect.current.translated !== null &&
          active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
        index = overIndex + (below ? 1 : 0);
      }
      const id = String(active.id);
      return {
        ...current,
        [from]: current[from].filter((item) => item !== id),
        [to]: [...target.slice(0, index), id, ...target.slice(index)],
      };
    });
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    const id = String(active.id);
    const snapshot = dragColumns;
    setActiveId(null);
    setDragColumns(null);
    const task = tasksById.get(id);
    if (!over || !snapshot || !task) return;

    const status = containerOf(active.id, snapshot);
    if (!status) return;
    let visible = snapshot[status];
    const overIndex = visible.indexOf(String(over.id));
    const activeIndex = visible.indexOf(id);
    if (overIndex >= 0 && activeIndex !== overIndex) visible = arrayMove(visible, activeIndex, overIndex);

    const full = fullColumns[status].filter((item) => item !== id);
    const { afterId, beforeId } = neighbours(visible, full, id);

    // Dropped where it already was: nothing to save.
    if (status === task.status) {
      const current = fullColumns[status];
      const index = current.indexOf(id);
      if ((current[index - 1] ?? null) === afterId && (current[index + 1] ?? null) === beforeId) return;
    }

    const after = afterId ? tasksById.get(afterId)?.position : undefined;
    const before = beforeId ? tasksById.get(beforeId)?.position : undefined;
    const position =
      after !== undefined && before !== undefined
        ? (after + before) / 2
        : after !== undefined
          ? after + GAP
          : before !== undefined
            ? before - GAP
            : GAP;

    startTransition(async () => {
      applyMove({ id, status, position });
      const result = await moveTask(id, { status, afterId, beforeId, expectedVersion: task.version });
      if (!result.ok) {
        toast.error(result.error);
        if (result.stale) router.refresh();
      }
    });
  }

  function handleDragCancel() {
    setActiveId(null);
    setDragColumns(null);
  }

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${titleOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${titleOf(active.id)} is over ${placeOf(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) =>
      over ? `${titleOf(active.id)} was dropped in ${placeOf(over.id)}.` : `${titleOf(active.id)} was dropped.`,
    onDragCancel: ({ active }) => `Moving ${titleOf(active.id)} was cancelled.`,
  };

  function titleOf(id: UniqueIdentifier) {
    return tasksById.get(String(id))?.title ?? "task";
  }

  function placeOf(id: UniqueIdentifier) {
    const status = containerOf(id, columns);
    if (!status) return "the board";
    const key = String(id);
    if (key.startsWith("column:")) return statusMeta[status].label;
    const list = columns[status];
    return `${statusMeta[status].label}, position ${list.indexOf(key) + 1} of ${list.length}`;
  }

  function clearFilters() {
    setQuery("");
    setAssignee(ANY);
    setPriority(ANY);
    setLabel(ANY);
  }

  return (
    <div className="flex min-h-0 flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-subtle" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tasks"
            aria-label="Search tasks"
            className="pl-8"
          />
        </div>

        <FilterSelect
          label="Assignee"
          value={assignee}
          onChange={setAssignee}
          display={
            assignee === ANY
              ? "Any assignee"
              : assignee === currentUserId
                ? "Assigned to me"
                : assignee === "none"
                  ? "Unassigned"
                  : displayName(peopleById.get(assignee) ?? { fullName: "", email: "" })
          }
        >
          <SelectItem value={ANY}>Any assignee</SelectItem>
          <SelectItem value={currentUserId}>Assigned to me</SelectItem>
          <SelectItem value="none">Unassigned</SelectItem>
          {members.some((person) => person.id !== currentUserId) ? <SelectSeparator /> : null}
          {members
            .filter((person) => person.id !== currentUserId)
            .map((person) => (
              <SelectItem key={person.id} value={person.id}>
                {displayName(person)}
              </SelectItem>
            ))}
        </FilterSelect>

        <FilterSelect
          label="Priority"
          value={priority}
          onChange={setPriority}
          display={priority === ANY ? "Any priority" : priorityMeta[priority as TaskPriority].label}
        >
          <SelectItem value={ANY}>Any priority</SelectItem>
          {taskPriorities.map((item) => (
            <SelectItem key={item} value={item}>
              <TaskPriorityIcon priority={item} />
              {priorityMeta[item].label}
            </SelectItem>
          ))}
        </FilterSelect>

        {labels.length > 0 ? (
          <FilterSelect
            label="Label"
            value={label}
            onChange={setLabel}
            display={label === ANY ? "Any label" : (labelsById.get(label)?.name ?? "Any label")}
          >
            <SelectItem value={ANY}>Any label</SelectItem>
            {labels.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </FilterSelect>
        ) : null}

        {filtering || query !== "" ? (
          <Button variant="ghost" onClick={clearFilters}>
            <X />
            Clear
          </Button>
        ) : null}

        <div className="flex items-center gap-2 sm:ml-auto">
          <span className="text-xs text-muted-foreground">Order</span>
          <FilterSelect
            label="Order"
            value={sort}
            onChange={(value) => setSort(value as SortMode)}
            display={{ manual: "Manual", priority: "Priority", due: "Due date" }[sort]}
          >
            <SelectItem value="manual">Manual</SelectItem>
            <SelectItem value="priority">Priority</SelectItem>
            <SelectItem value="due">Due date</SelectItem>
          </FilterSelect>
        </div>
      </div>

      {sort !== "manual" && !archived ? (
        <p className="-mt-2 text-xs text-muted-foreground">
          Cards are sorted by {sort === "priority" ? "priority" : "due date"}. Switch to Manual order to drag them.
        </p>
      ) : null}

      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "To move a task, press Space. Use the arrow keys to move it within and between columns, Space to drop it, or Escape to cancel.",
          },
        }}
      >
        <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
          {taskStatuses.map((status) => (
            <BoardColumn
              key={status}
              status={status}
              ids={columns[status]}
              total={fullColumns[status].length}
              filtering={filtering}
              addAction={
                canManage && !archived ? (
                  <CreateTaskDialog
                    projectId={props.projectId}
                    projectName={props.projectName}
                    members={members}
                    labels={labels}
                    labelWorkspaceId={props.labelWorkspaceId}
                    defaultStatus={status}
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Add task to ${statusMeta[status].label}`}
                        className="text-muted-foreground"
                      >
                        <Plus />
                      </Button>
                    }
                  />
                ) : null
              }
            >
              {columns[status].map((id) => {
                const task = tasksById.get(id);
                if (!task) return null;
                return (
                  <SortableCard
                    key={id}
                    task={task}
                    draggable={canMove(task)}
                    href={workspaceHref(props.workspaceSlug, `tasks/${id}`)}
                    people={peopleById}
                    labels={labelsById}
                  />
                );
              })}
            </BoardColumn>
          ))}
        </div>

        <DragOverlay dropAnimation={{ duration: 160, easing: "ease-out" }}>
          {activeTask ? (
            <TaskCard task={activeTask} people={peopleById} labels={labelsById} className="rotate-1 shadow-lg" />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

function BoardColumn({
  status,
  ids,
  total,
  filtering,
  addAction,
  children,
}: {
  status: TaskStatus;
  ids: string[];
  total: number;
  filtering: boolean;
  addAction: React.ReactNode;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(status) });
  const label = statusMeta[status].label;

  return (
    <section
      aria-label={label}
      className="flex w-[17.5rem] shrink-0 snap-start flex-col rounded-xl border bg-surface-raised/40 md:w-auto md:min-w-60 md:flex-1"
    >
      <header className="flex h-11 items-center gap-2 px-3">
        <TaskStatusIcon status={status} />
        <h2 className="text-[13px] font-medium">{label}</h2>
        <span className="text-xs text-subtle tabular-nums">
          {filtering && ids.length !== total ? `${ids.length} of ${total}` : ids.length}
        </span>
        <span className="ml-auto">{addAction}</span>
      </header>
      <SortableContext id={columnId(status)} items={ids} strategy={verticalListSortingStrategy}>
        <div
          ref={setNodeRef}
          className={cn(
            "flex min-h-32 flex-1 flex-col gap-2 rounded-b-xl px-2 pb-2 transition-colors",
            isOver && "bg-accent/40",
          )}
        >
          {children}
          {ids.length === 0 ? (
            <p className="flex flex-1 items-center justify-center rounded-lg border border-dashed px-3 py-6 text-center text-xs text-subtle">
              {filtering && total > 0 ? "No matching tasks" : "No tasks"}
            </p>
          ) : null}
        </div>
      </SortableContext>
    </section>
  );
}

function SortableCard({
  task,
  draggable,
  href,
  people,
  labels,
}: {
  task: BoardTask;
  draggable: boolean;
  href: string;
  people: Map<string, Person>;
  labels: Map<string, Label>;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    // Cards that can't be moved still mark places to drop others.
    disabled: { draggable: !draggable, droppable: false },
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...(draggable ? { ...attributes, ...listeners } : {})}
      aria-label={draggable ? `${task.title}, ${statusMeta[task.status].label}` : undefined}
      className={cn(
        "rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring",
        draggable && "cursor-grab touch-manipulation active:cursor-grabbing",
        isDragging && "opacity-40",
      )}
    >
      <TaskCard task={task} people={people} labels={labels} href={href} />
    </div>
  );
}

function TaskCard({
  task,
  people,
  labels,
  href,
  className,
}: {
  task: BoardTask;
  people: Map<string, Person>;
  labels: Map<string, Label>;
  href?: string;
  className?: string;
}) {
  const assignees = task.assigneeIds.map((id) => people.get(id)).filter((p): p is Person => Boolean(p));
  const taskLabels = task.labelIds.map((id) => labels.get(id)).filter((l): l is Label => Boolean(l));
  const done = task.status === "done";

  return (
    <article
      className={cn(
        "relative flex flex-col gap-2.5 rounded-lg border bg-surface p-3 text-[13px] shadow-xs transition-colors hover:border-border-strong",
        task.pending && "opacity-70",
        className,
      )}
    >
      <div className="flex items-start gap-2">
        <TaskPriorityIcon priority={task.priority} className="mt-0.5" />
        {href ? (
          <Link
            href={href}
            draggable={false}
            className={cn(
              "min-w-0 flex-1 leading-snug font-medium outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring",
              done && "text-muted-foreground",
            )}
          >
            <span className="line-clamp-3 break-words">{task.title}</span>
          </Link>
        ) : (
          <span className={cn("line-clamp-3 min-w-0 flex-1 leading-snug font-medium break-words", done && "text-muted-foreground")}>
            {task.title}
          </span>
        )}
      </div>

      {taskLabels.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1">
          {taskLabels.slice(0, 3).map((item) => (
            <LabelChip key={item.id} label={item} className="max-w-32" />
          ))}
          {taskLabels.length > 3 ? <span className="text-xs text-subtle">+{taskLabels.length - 3}</span> : null}
        </div>
      ) : null}

      {task.dueDate || assignees.length > 0 ? (
        <div className="flex min-h-5 items-center justify-between gap-2">
          <TaskDueDate dueDate={task.dueDate} status={task.status} className="text-xs" />
          <span className="ml-auto">{assignees.length > 0 ? <AvatarStack people={assignees} max={3} /> : null}</span>
        </div>
      ) : null}
    </article>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  display,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The chosen option's text, so it shows before the menu has ever opened. */
  display: string;
  children: React.ReactNode;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={cn("min-w-32", value !== ANY && label !== "Order" && "border-primary/40")}>
        <SelectValue>{display}</SelectValue>
      </SelectTrigger>
      <SelectContent>{children}</SelectContent>
    </Select>
  );
}

/**
 * Up and down move within a column (dnd-kit's default). Left and right jump
 * to the next column, next to the card at the same height.
 */
const boardKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  if (event.code !== "ArrowLeft" && event.code !== "ArrowRight") return sortableKeyboardCoordinates(event, args);
  event.preventDefault();
  const { active, collisionRect, droppableRects, droppableContainers } = args.context;
  if (!active || !collisionRect) return undefined;

  const centre = collisionRect.left + collisionRect.width / 2;
  const sign = event.code === "ArrowRight" ? 1 : -1;
  const enabled = droppableContainers.getEnabled();
  const column = enabled
    .filter((entry) => String(entry.id).startsWith("column:"))
    .map((entry) => ({ id: String(entry.id), rect: droppableRects.get(entry.id) }))
    .filter((entry) => entry.rect && sign * (entry.rect.left + entry.rect.width / 2 - centre) > collisionRect.width / 2)
    .sort((a, b) => sign * (a.rect!.left - b.rect!.left))[0];
  if (!column) return undefined;

  const cards = enabled
    .filter((entry) => entry.id !== active.id && entry.data.current?.sortable?.containerId === column.id)
    .map((entry) => droppableRects.get(entry.id))
    .filter((rect) => rect !== undefined)
    .sort((a, b) => Math.abs(a.top - collisionRect.top) - Math.abs(b.top - collisionRect.top));
  const target = cards[0];
  return target ? { x: target.left, y: target.top } : { x: column.rect!.left + 8, y: column.rect!.top + 8 };
};

function emptyColumns(): Columns {
  return { todo: [], in_progress: [], in_review: [], done: [] };
}

function byPriority(a: Task, b: Task) {
  return priorityMeta[a.priority].rank - priorityMeta[b.priority].rank;
}

function byDueDate(a: Task, b: Task) {
  if (a.dueDate === b.dueDate) return 0;
  if (a.dueDate === null) return 1;
  if (b.dueDate === null) return -1;
  return a.dueDate < b.dueDate ? -1 : 1;
}

/**
 * The saved neighbours for a drop. `visible` is the filtered column after the
 * drop; `full` is every task in that column except the moved one. The task
 * goes right after the visible card above it (or right before the one below),
 * so hidden cards keep their places.
 */
function neighbours(visible: string[], full: string[], id: string) {
  const index = visible.indexOf(id);
  const above = visible[index - 1];
  if (above !== undefined) {
    const at = full.indexOf(above);
    return { afterId: above, beforeId: full[at + 1] ?? null };
  }
  const below = visible[index + 1];
  if (below !== undefined) {
    const at = full.indexOf(below);
    return { afterId: full[at - 1] ?? null, beforeId: below };
  }
  // The only visible card in its column: put it at the end.
  return { afterId: full.at(-1) ?? null, beforeId: null };
}
