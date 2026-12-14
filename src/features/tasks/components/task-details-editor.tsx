"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { FormFeedback } from "@/components/forms/form-feedback";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { cn } from "@/lib/utils";
import { updateTask } from "../actions";
import { taskDetailsSchema, type TaskDetailsInput } from "../schemas";

/** The task's title and description, with an Edit mode for project managers. */
export function TaskDetailsEditor({
  taskId,
  title,
  description,
  canEdit,
  done,
}: {
  taskId: string;
  title: string;
  description: string;
  canEdit: boolean;
  done: boolean;
}) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div className="group flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <h1 className={cn("text-xl font-semibold tracking-tight break-words", done && "text-muted-foreground")}>
            {title}
          </h1>
          {canEdit ? (
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)} className="shrink-0">
              <Pencil />
              Edit
            </Button>
          ) : null}
        </div>
        {description ? (
          <p className="text-[13px] leading-relaxed break-words whitespace-pre-line">{description}</p>
        ) : (
          <p className="text-[13px] text-subtle">No description.</p>
        )}
      </div>
    );
  }

  return <EditForm taskId={taskId} title={title} description={description} onDone={() => setEditing(false)} />;
}

function EditForm({
  taskId,
  title,
  description,
  onDone,
}: {
  taskId: string;
  title: string;
  description: string;
  onDone: () => void;
}) {
  const form = useForm<TaskDetailsInput>({
    resolver: zodResolver(taskDetailsSchema),
    defaultValues: { title, description },
  });
  const { errors, isDirty } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) =>
        submit(() => updateTask(taskId, values), {
          onSuccess: (message) => {
            toast.success(message);
            onDone();
          },
        }),
      )}
      onKeyDown={(event) => {
        if (event.key === "Escape") onDone();
      }}
      className="flex flex-col gap-3"
    >
      {feedback?.type === "error" ? <FormFeedback feedback={feedback} /> : null}
      <div className="flex flex-col gap-1">
        <Input
          aria-label="Title"
          autoFocus
          maxLength={200}
          aria-invalid={errors.title ? true : undefined}
          className="h-10 text-base font-semibold"
          {...form.register("title")}
        />
        {errors.title ? <p className="text-xs text-danger">{errors.title.message}</p> : null}
      </div>
      <div className="flex flex-col gap-1">
        <Textarea
          aria-label="Description"
          rows={8}
          maxLength={10000}
          placeholder="Add details, links or acceptance criteria."
          aria-invalid={errors.description ? true : undefined}
          className="resize-y text-[13px]"
          {...form.register("description")}
        />
        {errors.description ? <p className="text-xs text-danger">{errors.description.message}</p> : null}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        <SubmitButton layout="inline" pending={isPending} pendingLabel="Saving…" disabled={!isDirty}>
          Save
        </SubmitButton>
      </div>
    </form>
  );
}
