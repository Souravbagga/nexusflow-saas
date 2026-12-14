"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Tag } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormFeedback } from "@/components/forms/form-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MemberPicker } from "@/features/projects/components/member-picker";
import type { Person } from "@/features/projects/types";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { createTask } from "../actions";
import { priorityMeta, statusMeta, taskPriorities, taskStatuses, type TaskStatus } from "../constants";
import { createTaskSchema, type CreateTaskInput } from "../schemas";
import type { Label } from "../types";
import { LabelChip } from "./label-chip";
import { LabelPicker } from "./label-picker";
import { TaskPriorityIcon, TaskStatusIcon } from "./task-icons";

type CreateTaskDialogProps = {
  trigger: ReactNode;
  projectId: string;
  projectName: string;
  /** Project members: only they can be assigned. */
  members: Person[];
  labels: Label[];
  /** Set when the user may create new labels. */
  labelWorkspaceId?: string;
  defaultStatus?: TaskStatus;
};

export function CreateTaskDialog(props: CreateTaskDialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{props.trigger}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle>New task</DialogTitle>
          <DialogDescription>In {props.projectName}</DialogDescription>
        </DialogHeader>
        {open ? <CreateTaskForm {...props} onDone={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CreateTaskForm({
  projectId,
  members,
  labels: initialLabels,
  labelWorkspaceId,
  defaultStatus = "todo",
  onDone,
}: CreateTaskDialogProps & { onDone: () => void }) {
  const ids = { description: useId(), status: useId(), priority: useId(), assignees: useId(), labels: useId() };
  const [labels, setLabels] = useState(initialLabels);
  const form = useForm<CreateTaskInput>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: "",
      description: "",
      status: defaultStatus,
      priority: "none",
      dueDate: "",
      assigneeIds: [],
      labelIds: [],
    },
  });
  const { errors } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);

  const onSubmit = form.handleSubmit((values) =>
    submit(() => createTask(projectId, values), {
      onSuccess: (message) => {
        toast.success(message);
        onDone();
      },
    }),
  );

  return (
    <form noValidate onSubmit={onSubmit}>
      <div className="flex flex-col gap-5 px-5 py-5">
        {feedback?.type === "error" ? <FormFeedback feedback={feedback} /> : null}
        <FieldGroup className="gap-4">
          <TextField
            label="Title"
            placeholder="What needs to be done?"
            autoFocus
            maxLength={200}
            error={errors.title?.message}
            {...form.register("title")}
          />

          <Field data-invalid={errors.description ? true : undefined} className="gap-1.5">
            <FieldLabel htmlFor={ids.description}>
              Description <span className="font-normal text-subtle">(optional)</span>
            </FieldLabel>
            <Textarea
              id={ids.description}
              rows={4}
              maxLength={10000}
              placeholder="Add details, links or acceptance criteria."
              aria-invalid={errors.description ? true : undefined}
              className="resize-y"
              {...form.register("description")}
            />
            {errors.description ? <FieldError>{errors.description.message}</FieldError> : null}
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field className="gap-1.5">
              <FieldLabel htmlFor={ids.status}>Status</FieldLabel>
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id={ids.status} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {taskStatuses.map((status) => (
                        <SelectItem key={status} value={status}>
                          <TaskStatusIcon status={status} />
                          {statusMeta[status].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <Field className="gap-1.5">
              <FieldLabel htmlFor={ids.priority}>Priority</FieldLabel>
              <Controller
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id={ids.priority} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {taskPriorities.map((priority) => (
                        <SelectItem key={priority} value={priority}>
                          <TaskPriorityIcon priority={priority} />
                          {priorityMeta[priority].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
            <TextField type="date" label="Due date" error={errors.dueDate?.message} {...form.register("dueDate")} />
          </div>

          <Field className="gap-1.5">
            <FieldLabel htmlFor={ids.assignees}>
              Assignees <span className="font-normal text-subtle">(optional)</span>
            </FieldLabel>
            <Controller
              control={form.control}
              name="assigneeIds"
              render={({ field }) => (
                <MemberPicker
                  id={ids.assignees}
                  people={members}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Assign people"
                  emptyLabel="Add people to the project to assign them"
                />
              )}
            />
          </Field>

          <Field className="gap-1.5">
            <FieldLabel htmlFor={ids.labels}>
              Labels <span className="font-normal text-subtle">(optional)</span>
            </FieldLabel>
            <Controller
              control={form.control}
              name="labelIds"
              render={({ field }) => (
                <LabelPicker
                  labels={labels}
                  value={field.value}
                  onChange={field.onChange}
                  createInWorkspaceId={labelWorkspaceId}
                  onLabelCreated={(label) => setLabels((current) => [...current, label])}
                >
                  <Button
                    id={ids.labels}
                    type="button"
                    variant="outline"
                    className="h-auto min-h-9 w-full justify-start px-3 py-1.5 font-normal"
                  >
                    {field.value.length === 0 ? (
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <Tag className="size-4" />
                        Add labels
                      </span>
                    ) : (
                      <span className="flex flex-wrap gap-1">
                        {labels
                          .filter((label) => field.value.includes(label.id))
                          .map((label) => (
                            <LabelChip key={label.id} label={label} />
                          ))}
                      </span>
                    )}
                  </Button>
                </LabelPicker>
              )}
            />
          </Field>
        </FieldGroup>
      </div>

      <DialogFooter className="m-0 border-t px-5 py-3">
        <DialogClose asChild>
          <Button type="button" variant="ghost">
            Cancel
          </Button>
        </DialogClose>
        <SubmitButton layout="inline" pending={isPending} pendingLabel="Creating…">
          Create task
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
