import { z } from "zod";
import { projectColors, projectStatuses } from "./constants";

/** "" (no date) or a real calendar date as YYYY-MM-DD, from <input type="date">. */
const optionalDate = z.union([
  z.literal(""),
  z.iso.date({ error: "Enter a valid date." }),
]);

const projectFields = {
  name: z
    .string()
    .trim()
    .min(2, "Use at least 2 characters.")
    .max(80, "Use 80 characters or fewer."),
  description: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  status: z.enum(projectStatuses),
  color: z.enum(projectColors),
  startDate: optionalDate,
  dueDate: optionalDate,
};

// ISO dates compare correctly as strings.
const datesInOrder = (value: { startDate: string; dueDate: string }) =>
  !value.startDate || !value.dueDate || value.dueDate >= value.startDate;
const datesError = { message: "The due date can't be before the start date.", path: ["dueDate"] };

export const projectDetailsSchema = z.object(projectFields).refine(datesInOrder, datesError);

export const createProjectSchema = z
  .object({
    ...projectFields,
    memberIds: z.array(z.uuid()).max(100, "Add up to 100 people at a time."),
  })
  .refine(datesInOrder, datesError);

export type ProjectDetailsInput = z.infer<typeof projectDetailsSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const addMembersSchema = z
  .array(z.uuid())
  .min(1, "Choose at least one person.")
  .max(100, "Add up to 100 people at a time.");
