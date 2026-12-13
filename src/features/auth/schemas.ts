import { z } from "zod";

/*
 * One schema per form, used twice: by React Hook Form in the browser (instant
 * feedback) and again inside the server action (the check that counts —
 * browser validation can be bypassed).
 */

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address")
  .max(254, "That email address is too long")
  .pipe(z.email("Enter a valid email address"));

/*
 * 72 is bcrypt's input limit (Supabase hashes with bcrypt); longer passwords
 * would be silently truncated. Keep in sync with the minimum length set in
 * Supabase → Authentication → Providers → Email.
 */
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

export const loginSchema = z.object({
  email,
  // No strength rules at login: we only check what the user already has.
  password: z.string().min(1, "Enter your password").max(72, "Use 72 characters or fewer"),
});

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(80, "Use 80 characters or fewer"),
  email,
  password: newPassword,
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password: newPassword,
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
