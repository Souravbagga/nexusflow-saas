import { z } from "zod";
import { projectColors } from "@/features/projects/constants";
import { taskPriorities, taskStatuses } from "./constants";

const optionalDate = z.union([z.literal(""), z.iso.date({ error: "Enter a valid date." })]);

const taskFields = {
  title: z.string().trim().min(1, "Give the task a title.").max(200, "Use 200 characters or fewer."),
  description: z.string().trim().max(10000, "Use 10,000 characters or fewer."),
  status: z.enum(taskStatuses),
  priority: z.enum(taskPriorities),
  dueDate: optionalDate,
};

export const createTaskSchema = z.object({
  ...taskFields,
  assigneeIds: z.array(z.uuid()).max(50, "Assign up to 50 people."),
  labelIds: z.array(z.uuid()).max(50, "Use up to 50 labels."),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

/** Any subset of a task's own fields, for inline edits on the task page. */
export const taskPatchSchema = z
  .object(taskFields)
  .partial()
  .strict()
  .refine((patch) => Object.keys(patch).length > 0, "Nothing to change.");
export type TaskPatch = z.infer<typeof taskPatchSchema>;

export const taskDetailsSchema = z.object({ title: taskFields.title, description: taskFields.description });
export type TaskDetailsInput = z.infer<typeof taskDetailsSchema>;

export const idListSchema = z.array(z.uuid()).max(50);

export const commentSchema = z.object({
  body: z.string().trim().min(1, "Write something first.").max(5000, "Use 5,000 characters or fewer."),
});
export type CommentInput = z.infer<typeof commentSchema>;

export const labelSchema = z.object({
  name: z.string().trim().min(1, "Name the label.").max(40, "Use 40 characters or fewer."),
  color: z.enum(projectColors),
});
