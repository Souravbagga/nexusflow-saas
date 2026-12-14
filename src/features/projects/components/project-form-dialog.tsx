"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { cn } from "@/lib/utils";
import { createProject, updateProject } from "../actions";
import { colorClasses, projectColors, projectStatuses, statusMeta } from "../constants";
import { createProjectSchema, type CreateProjectInput } from "../schemas";
import type { Person, Project } from "../types";
import { MemberPicker } from "./member-picker";

type ProjectFormDialogProps = {
  /** Opens the dialog. Leave out and pass open/onOpenChange to control it. */
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
} & (
  | { mode: "create"; workspaceId: string; people: Person[] }
  | { mode: "edit"; project: Project }
);

const emptyProject: CreateProjectInput = {
  name: "",
  description: "",
  status: "active",
  color: "violet",
  startDate: "",
  dueDate: "",
  memberIds: [],
};

/** Create or edit a project in a dialog. One form, so both stay in step. */
export function ProjectFormDialog(props: ProjectFormDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = props.open ?? uncontrolledOpen;
  const setOpen = props.onOpenChange ?? setUncontrolledOpen;
  const isEdit = props.mode === "edit";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {props.trigger ? <DialogTrigger asChild>{props.trigger}</DialogTrigger> : null}
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-lg">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle>{isEdit ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Changes are visible to everyone in the project."
              : "You'll be the project lead. You can add people now or later."}
          </DialogDescription>
        </DialogHeader>
        {/* Mounted only while open, so each opening starts from fresh values. */}
        {open ? <ProjectForm {...props} onDone={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ProjectForm(props: ProjectFormDialogProps & { onDone: () => void }) {
  const isEdit = props.mode === "edit";
  const ids = { description: useId(), status: useId(), members: useId() };

  const form = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: isEdit
      ? {
          name: props.project.name,
          description: props.project.description,
          status: props.project.status,
          color: props.project.color,
          startDate: props.project.startDate ?? "",
          dueDate: props.project.dueDate ?? "",
          memberIds: [],
        }
      : emptyProject,
  });
  const { errors, isDirty } = form.formState;
  const { isPending, feedback, submit } = useActionSubmit(form.setError);

  const onSubmit = form.handleSubmit((values) => {
    if (props.mode === "edit") {
      // The server's schema ignores memberIds; members are managed on the project page.
      submit(() => updateProject(props.project.id, values), {
        onSuccess: (message) => {
          toast.success(message);
          props.onDone();
        },
      });
    } else {
      // Success redirects to the new project's page.
      submit(() => createProject(props.workspaceId, values));
    }
  });

  return (
    <form noValidate onSubmit={onSubmit}>
      <div className="flex flex-col gap-5 px-5 py-5">
        {feedback?.type === "error" ? <FormFeedback feedback={feedback} /> : null}
        <FieldGroup className="gap-4">
          <TextField
            label="Name"
            placeholder="Website redesign"
            autoFocus
            maxLength={80}
            error={errors.name?.message}
            {...form.register("name")}
          />

          <Field data-invalid={errors.description ? true : undefined} className="gap-1.5">
            <FieldLabel htmlFor={ids.description}>
              Description <span className="font-normal text-subtle">(optional)</span>
            </FieldLabel>
            <Textarea
              id={ids.description}
              rows={3}
              maxLength={2000}
              placeholder="What is this project about? What does done look like?"
              aria-invalid={errors.description ? true : undefined}
              className="resize-none"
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
                      {projectStatuses.map((status) => (
                        <SelectItem key={status} value={status}>
                          <span className={cn("size-2 rounded-full", statusMeta[status].dot)} />
                          {statusMeta[status].label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>

            <TextField
              type="date"
              label="Start date"
              error={errors.startDate?.message}
              {...form.register("startDate", { deps: ["dueDate"] })}
            />
            <TextField
              type="date"
              label="Due date"
              error={errors.dueDate?.message}
              {...form.register("dueDate")}
            />
          </div>

          <Field className="gap-1.5">
            <FieldTitle>Colour</FieldTitle>
            <Controller
              control={form.control}
              name="color"
              render={({ field }) => (
                <div role="radiogroup" aria-label="Colour" className="flex flex-wrap items-center gap-2">
                  {projectColors.map((color) => {
                    const selected = field.value === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        aria-label={colorClasses[color].label}
                        onClick={() => field.onChange(color)}
                        className={cn(
                          "grid size-6 place-items-center rounded-full outline-none transition-transform",
                          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                          colorClasses[color].swatch,
                          selected ? "ring-2 ring-foreground/80 ring-offset-2 ring-offset-background" : "hover:scale-110",
                        )}
                      >
                        {selected ? <Check className="size-3.5 text-white" strokeWidth={3} /> : null}
                      </button>
                    );
                  })}
                </div>
              )}
            />
          </Field>

          {props.mode === "create" ? (
            <Field className="gap-1.5">
              <FieldLabel htmlFor={ids.members}>
                Members <span className="font-normal text-subtle">(optional)</span>
              </FieldLabel>
              <Controller
                control={form.control}
                name="memberIds"
                render={({ field }) => (
                  <MemberPicker id={ids.members} people={props.people} value={field.value} onChange={field.onChange} />
                )}
              />
              <FieldDescription>Only members, owners and admins can see a project.</FieldDescription>
            </Field>
          ) : null}
        </FieldGroup>
      </div>

      <DialogFooter className="m-0 border-t px-5 py-3">
        <DialogClose asChild>
          <Button type="button" variant="ghost">
            Cancel
          </Button>
        </DialogClose>
        <SubmitButton
          layout="inline"
          pending={isPending}
          pendingLabel={isEdit ? "Saving…" : "Creating…"}
          disabled={isEdit && !isDirty}
        >
          {isEdit ? "Save changes" : "Create project"}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
