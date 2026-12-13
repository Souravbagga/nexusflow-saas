"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TextFieldProps = Omit<ComponentProps<"input">, "id"> & {
  label: string;
  error?: string;
  hint?: string;
  /** Rendered at the right of the label row, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode;
};

/**
 * Labelled input with accessible error wiring (aria-invalid, aria-describedby).
 * Password fields get a show/hide toggle.
 */
export function TextField({
  label,
  error,
  hint,
  labelAction,
  type = "text",
  className,
  ...inputProps
}: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";

  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ");

  return (
    <Field data-invalid={error ? true : undefined} className="gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <FieldLabel htmlFor={id} className="text-[13px]">
          {label}
        </FieldLabel>
        {labelAction}
      </div>

      <div className="relative">
        <Input
          id={id}
          type={isPassword && revealed ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn("h-9", isPassword && "pr-9", className)}
          {...inputProps}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? "Hide password" : "Show password"}
            aria-pressed={revealed}
            className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-r-lg text-subtle transition-colors outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        ) : null}
      </div>

      {error ? (
        <FieldError id={errorId} className="text-xs">
          {error}
        </FieldError>
      ) : hint ? (
        <FieldDescription id={hintId} className="text-xs">
          {hint}
        </FieldDescription>
      ) : null}
    </Field>
  );
}
