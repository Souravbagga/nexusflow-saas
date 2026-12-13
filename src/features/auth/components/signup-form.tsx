"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FieldGroup } from "@/components/ui/field";
import { signUp } from "../actions";
import { useAuthSubmit } from "../hooks/use-auth-submit";
import { signupSchema, type SignupInput } from "../schemas";
import { FormFeedback } from "./form-feedback";
import { SubmitButton } from "./submit-button";
import { TextField } from "./text-field";

export function SignupForm() {
  const form = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });
  const { errors } = form.formState;
  const { isPending, feedback, submit } = useAuthSubmit(form.setError);

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((values) => submit(() => signUp(values)))}
      className="flex flex-col gap-5"
    >
      <FormFeedback feedback={feedback} />
      <FieldGroup className="gap-4">
        <TextField
          label="Full name"
          autoComplete="name"
          autoFocus
          error={errors.fullName?.message}
          {...form.register("fullName")}
        />
        <TextField
          label="Work email"
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...form.register("email")}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, with a letter and a number."
          error={errors.password?.message}
          {...form.register("password")}
        />
      </FieldGroup>
      <SubmitButton pending={isPending} pendingLabel="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
