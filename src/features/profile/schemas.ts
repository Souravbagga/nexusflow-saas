import { z } from "zod";

export const profileFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(80, "Use 80 characters or fewer"),
});

export type ProfileFormInput = z.infer<typeof profileFormSchema>;
