"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { FieldGroup } from "@/components/ui/field";
import { authRoutes } from "@/lib/auth/routes";
import { signIn } from "../actions";
import { useAuthSubmit } from "../hooks/use-auth-submit";
import { loginSchema, type LoginInput } from "../schemas";
import { FormFeedback } from "./form-feedback";
import { SubmitButton } from "./submit-button";
import { TextField } from "./text-field";

export function LoginForm({ next }: { next?: string }) {
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = form.formState;
  const { isPending, feedback, submit } = useAuthSubmit(form.setError);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => submit(() => signIn(values, next)))}
      className="flex flex-col gap-5"
    >
      <FormFeedback feedback={feedback} />
      <FieldGroup className="gap-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          autoFocus
          error={errors.email?.message}
          {...form.register("email")}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          labelAction={
            <Link
              href={authRoutes.forgotPassword}
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Forgot password?
            </Link>
          }
          {...form.register("password")}
        />
      </FieldGroup>
      <SubmitButton pending={isPending} pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
    </form>
  );
}
